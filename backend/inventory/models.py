from django.conf import settings
from django.db import models


class Product(models.Model):
    UNIT_CHOICES = [
        ('kg', 'Kilograms'),
        ('piece', 'Pieces'),
        ('bunch', 'Bunches'),
        ('litre', 'Litres'),
    ]

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='products',
    )
    name = models.CharField(max_length=100)
    unit = models.CharField(max_length=10, choices=UNIT_CHOICES, default='kg')
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    buying_price = models.DecimalField('Buying price (Kshs)', max_digits=10,decimal_places=2)
    selling_price = models.DecimalField('Selling price (Kshs)', max_digits=10, decimal_places=2)
    low_stock_level = models.DecimalField(max_digits=10, decimal_places=2, default=5)
    pieces_per_unit = models.DecimalField('Pieces per unit', max_digits=10, decimal_places=2, null=True, blank=True
    )
    expiry_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.owner})"