from collections import defaultdict
from datetime import timedelta

from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response

from customers.models import Customer, Payment
from finance.models import Expense, Spoilage
from sales.models import Sale


@api_view(['GET'])
def report_view(request):
    user = request.user
    today = timezone.localdate()
    period = request.query_params.get('period', 'today')

    if period == 'week':
        start = today - timedelta(days=6)
    elif period == 'month':
        start = today.replace(day=1)
    else:
        period = 'today'
        start = today

    in_range = {'created_at__date__gte': start, 'created_at__date__lte': today}

    sales = Sale.objects.filter(owner=user, **in_range).prefetch_related('items')
    expenses = Expense.objects.filter(owner=user, **in_range)
    spoilages = Spoilage.objects.filter(owner=user, **in_range)
    payments = Payment.objects.filter(owner=user, **in_range)

    by_method = {'cash': 0, 'mpesa': 0, 'credit': 0}
    sales_total = 0
    gross_profit = 0
    products = defaultdict(lambda: {'quantity': 0, 'revenue': 0})

    for sale in sales:
        for item in sale.items.all():
            revenue = float(item.quantity * item.selling_price)
            sales_total += revenue
            by_method[sale.payment_method] += revenue
            gross_profit += float((item.selling_price - item.buying_price) * item.quantity)
            products[item.product_name]['quantity'] += float(item.quantity)
            products[item.product_name]['revenue'] += revenue

    expenses_total = 0
    by_category = defaultdict(float)
    for expense in expenses:
        expenses_total += float(expense.amount)
        by_category[expense.get_category_display()] += float(expense.amount)

    spoilage_total = sum(float(s.loss_amount) for s in spoilages)
    payments_total = sum(float(p.amount) for p in payments)

    owed_total = sum(
        max(float(c.balance()), 0) for c in Customer.objects.filter(owner=user)
    )

    top_products = sorted(
        ({'name': name, **data} for name, data in products.items()),
        key=lambda p: p['revenue'],
        reverse=True,
    )[:5]

    return Response({
        'period': period,
        'start': str(start),
        'end': str(today),
        'sales_total': sales_total,
        'by_method': by_method,
        'gross_profit': gross_profit,
        'expenses_total': expenses_total,
        'expenses_by_category': [
            {'name': name, 'total': total} for name, total in by_category.items()
        ],
        'spoilage_total': spoilage_total,
        'net_profit': gross_profit - expenses_total - spoilage_total,
        'payments_received': payments_total,
        'owed_total': owed_total,
        'top_products': top_products,
    })