from rest_framework import serializers
from .models import Product


class ProductSerializer(serializers.ModelSerializer):
    is_low = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'unit', 'buying_price', 'selling_price',
            'quantity', 'low_stock_level','pieces_per_unit', 'expiry_date', 'is_low',
        ]

    def get_is_low(self, obj):
        return obj.quantity <= obj.low_stock_level