from decimal import Decimal

from django.conf import settings
from django.db import models
from django.db.models import Sum


class Customer(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='customers',
    )
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=15, blank=True)
    is_archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def credit_total(self):
        total = Decimal('0')
        credit_sales = self.sales.filter(payment_method='credit').prefetch_related('items')
        for sale in credit_sales:
            for item in sale.items.all():
                total += item.quantity * item.selling_price
        return total

    def paid_total(self):
        return self.payments.aggregate(total=Sum('amount'))['total'] or Decimal('0')

    def balance(self):
        return self.credit_total() - self.paid_total()

    def __str__(self):
        return f"{self.name} ({self.owner})"


class Payment(models.Model):
    METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('mpesa', 'M-Pesa'),
    ]

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='payments',
    )
    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name='payments',
    )
    amount = models.DecimalField('Amount (KSh)', max_digits=10, decimal_places=2)
    method = models.CharField(max_length=10, choices=METHOD_CHOICES, default='cash')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.customer.name} paid KSh {self.amount}"