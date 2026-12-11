from django.conf import settings
from django.db import models

from inventory.models import Product


class Expense(models.Model):
    CATEGORY_CHOICES = [
        ('packaging', 'Packaging'),
        ('transport', 'Transport'),
        ('mchukuzi', 'Mchukuzi (porter)'),
        ('market_fees', 'Market fees / rent'),
        ('other', 'Other'),
    ]

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='expenses',
    )
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='other')
    description = models.CharField(max_length=200)
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=1)
    unit_price = models.DecimalField('Price each (KSh)', max_digits=10, decimal_places=2, default=0)
    amount = models.DecimalField('Total (KSh)', max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if self.unit_price:
            self.amount = self.quantity * self.unit_price
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.get_category_display()}: {self.description} - KSh {self.amount}"


class Spoilage(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='spoilages',
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.SET_NULL,
        null=True,
        related_name='spoilages',
    )
    product_name = models.CharField(max_length=100)
    quantity = models.DecimalField(max_digits=10, decimal_places=2)
    loss_amount = models.DecimalField('Loss (KSh)', max_digits=10, decimal_places=2)
    entered_as = models.CharField(max_length=50, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.quantity} {self.product_name} spoiled"