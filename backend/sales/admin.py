from django.contrib import admin
from .models import Sale, SaleItem


class SaleItemInline(admin.TabularInline):
    model = SaleItem
    extra = 1


@admin.register(Sale)
class SaleAdmin(admin.ModelAdmin):
    list_display = ('id', 'payment_method', 'customer', 'owner', 'created_at')
    list_filter = ('payment_method',)
    inlines = [SaleItemInline]

# Register your models here.
