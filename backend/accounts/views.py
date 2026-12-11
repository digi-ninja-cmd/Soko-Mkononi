from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework.authtoken.models import Token
from rest_framework.decorators import (
    api_view, authentication_classes, permission_classes, throttle_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from .models import Profile


def user_info(user, token):
    profile = Profile.objects.filter(user=user).first()
    return {
        'token': token.key,
        'name': user.first_name or user.username,
        'stall': profile.stall_name if profile else '',
        'is_admin': user.is_staff or user.is_superuser,
    }


@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    username = request.data.get('username', '').strip()
    password = request.data.get('password', '')
    first_name = request.data.get('first_name', '').strip()
    stall_name = request.data.get('stall_name', '').strip()
    email = request.data.get('email', '').strip()

    if not username or not password:
        return Response({'error': 'Username and password are required'}, status=400)
    if len(password) < 6:
        return Response({'error': 'Password must be at least 6 characters'}, status=400)
    if User.objects.filter(username=username).exists():
        return Response({'error': 'That username is already taken'}, status=400)
    if email:
        if '@' not in email or '.' not in email.split('@')[-1]:
            return Response({'error': 'Enter a valid email address'}, status=400)
        if User.objects.filter(email__iexact=email).exists():
            return Response({'error': 'That email is already registered'}, status=400)

    user = User.objects.create_user(
        username=username,
        password=password,
        first_name=first_name,
        email=email,
    )
    Profile.objects.create(user=user, stall_name=stall_name)

    token = Token.objects.create(user=user)
    return Response(user_info(user, token), status=201)


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    username = request.data.get('username')
    password = request.data.get('password')

    user = authenticate(username=username, password=password)
    if user is None:
        return Response({'error': 'Wrong username or password'}, status=400)

    token, _ = Token.objects.get_or_create(user=user)
    return Response(user_info(user, token))


@api_view(['POST'])
def logout_view(request):
    request.user.auth_token.delete()
    return Response({'message': 'Logged out'})


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle])
def forgot_password_view(request):
    email = request.data.get('email', '').strip()

    if email:
        for user in User.objects.filter(email__iexact=email, is_active=True):
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            link = f'{settings.FRONTEND_URL}/reset-password/{uid}/{token}'
            send_mail(
                'Reset your Soko Mkononi password',
                f'Hello {user.first_name or user.username},\n\n'
                f'Open this link to choose a new password. It works for one hour:\n\n{link}\n\n'
                'If you did not ask for this, ignore this message and your password stays the same.',
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=True,
            )

    # The same answer whether or not the email exists, so nobody can check who is registered
    return Response({'message': 'If that email is registered, a reset link has been sent.'})


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle])
def reset_password_view(request):
    uid = request.data.get('uid', '')
    token = request.data.get('token', '')
    password = request.data.get('password', '')

    try:
        user = User.objects.get(pk=force_str(urlsafe_base64_decode(uid)))
    except (User.DoesNotExist, ValueError, TypeError, OverflowError):
        user = None

    if user is None or not default_token_generator.check_token(user, token):
        return Response({'error': 'This reset link is invalid or has expired.'}, status=400)
    if len(password) < 6:
        return Response({'error': 'Password must be at least 6 characters'}, status=400)

    user.set_password(password)
    user.save()
    Token.objects.filter(user=user).delete()  # logs the account out on every device
    return Response({'message': 'Password changed. You can log in now.'})


@api_view(['POST'])
def change_password_view(request):
    old_password = request.data.get('old_password', '')
    new_password = request.data.get('new_password', '')

    if not request.user.check_password(old_password):
        return Response({'error': 'Your current password is wrong.'}, status=400)
    if len(new_password) < 6:
        return Response({'error': 'New password must be at least 6 characters'}, status=400)

    request.user.set_password(new_password)
    request.user.save()
    return Response({'message': 'Password changed.'})