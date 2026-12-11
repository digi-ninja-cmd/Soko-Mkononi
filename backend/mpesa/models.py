from django.conf import settings
from django.db import models


class MpesaPayment(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('success', 'Success'),
        ('failed', 'Failed'),
    ]

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='mpesa_payments',
    )
    phone = models.CharField(max_length=15)
    amount = models.DecimalField('Amount (KSh)', max_digits=10, decimal_places=2)
    checkout_request_id = models.CharField(max_length=100, blank=True, db_index=True)
    receipt_number = models.CharField(max_length=30, blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    result_desc = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.phone} KSh {self.amount} ({self.status})"

# Create your models here.
