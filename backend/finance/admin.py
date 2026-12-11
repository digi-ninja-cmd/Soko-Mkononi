from django.contrib import admin
from .models import Expense, Spoilage


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ('category', 'description', 'quantity', 'unit_price', 'amount', 'owner', 'created_at')
    list_filter = ('category',)


@admin.register(Spoilage)
class SpoilageAdmin(admin.ModelAdmin):
    list_display = ('product_name', 'quantity', 'loss_amount', 'owner', 'created_at')
