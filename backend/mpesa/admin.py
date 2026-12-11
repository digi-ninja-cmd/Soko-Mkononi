from django.contrib import admin
from .models import MpesaPayment


@admin.register(MpesaPayment)
class MpesaPaymentAdmin(admin.ModelAdmin):
    list_display = ('phone', 'amount', 'status', 'receipt_number', 'owner', 'created_at')
    list_filter = ('status',)

# Register your models here.
