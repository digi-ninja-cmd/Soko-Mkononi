from django.contrib import admin
from .models import Customer, Payment


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ('name', 'phone', 'owner', 'is_archived')
    list_filter = ('is_archived',)
    search_fields = ('name', 'phone')


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('customer', 'amount', 'method', 'owner', 'created_at')