from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response

from customers.models import Customer, Payment
from finance.models import Expense, Spoilage
from sales.models import Sale


@api_view(['GET'])
def dashboard_view(request):
    user = request.user
    today = timezone.localdate()

    sales = Sale.objects.filter(owner=user, created_at__date=today).prefetch_related('items')
    expenses = Expense.objects.filter(owner=user, created_at__date=today)
    spoilages = Spoilage.objects.filter(owner=user, created_at__date=today)
    payments = Payment.objects.filter(owner=user, created_at__date=today).select_related('customer')

    sales_total = 0
    gross_profit = 0
    cash_sales = 0
    entries = []

    for sale in sales:
        if sale.payment_method == 'cash':
            kind, badge, negative = 'Sale · Cash', 'success', False
        elif sale.payment_method == 'mpesa':
            kind, badge, negative = 'Sale · M-Pesa', 'info text-dark', False
        else:
            kind, badge, negative = 'Credit', 'warning text-dark', True

        for item in sale.items.all():
            total = float(item.quantity * item.selling_price)
            profit = float((item.selling_price - item.buying_price) * item.quantity)
            sales_total += total
            gross_profit += profit
            if sale.payment_method == 'cash':
                cash_sales += total

            description = f"{float(item.quantity):g} x {item.product_name}"
            if sale.payment_method == 'credit' and sale.customer:
                description = f"{sale.customer.name} — {description}"

            entries.append((sale.created_at, {
                'id': f'sale-{item.id}',
                'type': kind,
                'badge': badge,
                'description': description,
                'amount': total,
                'negative': negative,
            }))

    cash_payments = 0
    for payment in payments:
        amount = float(payment.amount)
        if payment.method == 'cash':
            cash_payments += amount
        entries.append((payment.created_at, {
            'id': f'payment-{payment.id}',
            'type': f'Payment · {payment.get_method_display()}',
            'badge': 'primary',
            'description': f'{payment.customer.name} paid back',
            'amount': amount,
            'negative': False,
        }))

    expenses_total = 0
    for expense in expenses:
        expenses_total += float(expense.amount)
        entries.append((expense.created_at, {
            'id': f'expense-{expense.id}',
            'type': 'Expense',
            'badge': 'secondary',
            'description': (
                f"{expense.get_category_display()} — {float(expense.quantity):g} x {expense.description}"
                if expense.unit_price
                else f"{expense.get_category_display()} — {expense.description}"
            ),
            'amount': float(expense.amount),
            'negative': True,
        }))

    spoilage_total = 0
    for spoilage in spoilages:
        spoilage_total += float(spoilage.loss_amount)
        entries.append((spoilage.created_at, {
            'id': f'spoilage-{spoilage.id}',
            'type': 'Spoilage',
            'badge': 'danger',
            'description': f"{spoilage.entered_as or format(float(spoilage.quantity), 'g')} {spoilage.product_name} spoiled",
            'amount': float(spoilage.loss_amount),
            'negative': True,
        }))

    entries.sort(key=lambda entry: entry[0], reverse=True)
    activity = []
    for created_at, row in entries:
        row['time'] = timezone.localtime(created_at).strftime('%H:%M')
        activity.append(row)

    debtors = []
    for customer in Customer.objects.filter(owner=user):
        balance = float(customer.balance())
        if balance > 0:
            debtors.append({
                'id': customer.id,
                'name': customer.name,
                'phone': customer.phone,
                'balance': balance,
            })
    debtors.sort(key=lambda d: d['balance'], reverse=True)

    return Response({
        'sales_today': sales_total,
        'profit_today': gross_profit - expenses_total - spoilage_total,
        'expenses_today': expenses_total,
        'cash_in_hand': cash_sales + cash_payments - expenses_total,
        'owed_total': sum(d['balance'] for d in debtors),
        'owed_count': len(debtors),
        'debtors': debtors[:3],
        'activity': activity,
    })