import base64
import secrets
from decimal import Decimal

import requests
from django.conf import settings
from django.utils import timezone
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import MpesaPayment


def base_url():
    if settings.MPESA_ENV == 'production':
        return 'https://api.safaricom.co.ke'
    return 'https://sandbox.safaricom.co.ke'


def get_access_token():
    response = requests.get(
        f'{base_url()}/oauth/v1/generate?grant_type=client_credentials',
        auth=(settings.MPESA_CONSUMER_KEY, settings.MPESA_CONSUMER_SECRET),
        timeout=30,
    )
    response.raise_for_status()
    return response.json()['access_token']


def make_password():
    timestamp = timezone.localtime().strftime('%Y%m%d%H%M%S')
    password = base64.b64encode(
        f'{settings.MPESA_SHORTCODE}{settings.MPESA_PASSKEY}{timestamp}'.encode()
    ).decode()
    return password, timestamp


def clean_phone(phone):
    """Turn 0712345678 or +254712345678 into 254712345678."""
    phone = ''.join(ch for ch in str(phone) if ch.isdigit())
    if phone.startswith('0'):
        phone = '254' + phone[1:]
    if phone.startswith('7') or phone.startswith('1'):
        phone = '254' + phone
    return phone


def ask_daraja(payment):
    """If the callback has not arrived, ask Safaricom directly what happened."""
    password, timestamp = make_password()
    try:
        token = get_access_token()
        response = requests.post(
            f'{base_url()}/mpesa/stkpushquery/v1/query',
            json={
                'BusinessShortCode': settings.MPESA_SHORTCODE,
                'Password': password,
                'Timestamp': timestamp,
                'CheckoutRequestID': payment.checkout_request_id,
            },
            headers={'Authorization': f'Bearer {token}'},
            timeout=30,
        )
        data = response.json()
    except Exception:
        return  # try again on the next check

    if 'ResultCode' not in data:
        return  # still being processed

    payment.refresh_from_db()
    if payment.status != 'pending':
        return

    if str(data['ResultCode']) == '0':
        payment.status = 'success'
        payment.receipt_number = f'REF-{payment.id}'
    else:
        payment.status = 'failed'
    payment.result_desc = str(data.get('ResultDesc', ''))[:255]
    payment.save()


@api_view(['POST'])
def stk_push(request):
    phone = clean_phone(request.data.get('phone', ''))
    try:
        amount = Decimal(str(request.data.get('amount', '0')))
    except Exception:
        return Response({'error': 'Enter a valid amount.'}, status=400)

    if len(phone) != 12 or not phone.startswith('254'):
        return Response({'error': 'Enter a valid Safaricom number, like 0712345678.'}, status=400)
    if amount < 1:
        return Response({'error': 'Amount must be at least KSh 1.'}, status=400)

    payment = MpesaPayment.objects.create(owner=request.user, phone=phone, amount=amount)

    password, timestamp = make_password()
    payload = {
        'BusinessShortCode': settings.MPESA_SHORTCODE,
        'Password': password,
        'Timestamp': timestamp,
        'TransactionType': 'CustomerPayBillOnline',
        'Amount': int(amount),
        'PartyA': phone,
        'PartyB': settings.MPESA_SHORTCODE,
        'PhoneNumber': phone,
        'CallBackURL': f'{settings.MPESA_CALLBACK_BASE}/api/mpesa/callback/{settings.MPESA_CALLBACK_SECRET}/',
        'AccountReference': f'SokoMkononi{payment.id}',
        'TransactionDesc': 'Soko Mkononi sale',
    }

    try:
        token = get_access_token()
        response = requests.post(
            f'{base_url()}/mpesa/stkpush/v1/processrequest',
            json=payload,
            headers={'Authorization': f'Bearer {token}'},
            timeout=30,
        )
        data = response.json()
    except Exception:
        payment.status = 'failed'
        payment.result_desc = 'Could not reach M-Pesa.'
        payment.save()
        return Response({'error': 'Could not reach M-Pesa. Try again.'}, status=502)

    if data.get('ResponseCode') != '0':
        payment.status = 'failed'
        payment.result_desc = data.get('errorMessage') or data.get('ResponseDescription', 'Request failed.')
        payment.save()
        return Response({'error': payment.result_desc}, status=400)

    payment.checkout_request_id = data['CheckoutRequestID']
    payment.save()
    return Response({'id': payment.id, 'status': 'pending'}, status=201)


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def callback(request, secret):
    # Daraja calls this address, not React. The secret in the URL keeps strangers out.
    if secret != settings.MPESA_CALLBACK_SECRET:
        return Response({'ResultCode': 1, 'ResultDesc': 'Rejected'}, status=403)

    body = request.data.get('Body', {}).get('stkCallback', {})
    payment = MpesaPayment.objects.filter(
        checkout_request_id=body.get('CheckoutRequestID', '')
    ).first()

    if payment and payment.status == 'pending':
        payment.result_desc = body.get('ResultDesc', '')[:255]
        if body.get('ResultCode') == 0:
            payment.status = 'success'
            items = body.get('CallbackMetadata', {}).get('Item', [])
            for item in items:
                if item.get('Name') == 'MpesaReceiptNumber':
                    payment.receipt_number = str(item.get('Value', ''))
        else:
            payment.status = 'failed'
        payment.save()

    return Response({'ResultCode': 0, 'ResultDesc': 'Accepted'})


@api_view(['GET'])
def status(request, payment_id):
    payment = MpesaPayment.objects.filter(pk=payment_id, owner=request.user).first()
    if payment is None:
        return Response({'error': 'Not found.'}, status=404)

    # No callback after 10 seconds? Ask Safaricom directly.
    age = (timezone.now() - payment.created_at).total_seconds()
    if payment.status == 'pending' and payment.checkout_request_id and age > 10:
        ask_daraja(payment)
        payment.refresh_from_db()

    return Response({
        'id': payment.id,
        'status': payment.status,
        'receipt_number': payment.receipt_number,
        'message': payment.result_desc,
        'sandbox': settings.MPESA_ENV != 'production',
    })


@api_view(['POST'])
def simulate(request, payment_id):
    # Testing only: pretends the customer paid. Never works in production.
    if settings.MPESA_ENV == 'production':
        return Response({'error': 'Simulation is only available in the sandbox.'}, status=403)

    payment = MpesaPayment.objects.filter(pk=payment_id, owner=request.user).first()
    if payment is None:
        return Response({'error': 'Not found.'}, status=404)
    if payment.status != 'pending':
        return Response({'error': 'This payment is already finished.'}, status=400)

    payment.status = 'success'
    payment.receipt_number = 'SIM' + secrets.token_hex(4).upper()
    payment.result_desc = 'Simulated in sandbox'
    payment.save()
    return Response({'status': 'success', 'receipt_number': payment.receipt_number})