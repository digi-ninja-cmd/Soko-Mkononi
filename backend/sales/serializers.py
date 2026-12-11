from django.db import transaction
from rest_framework import serializers

from inventory.models import Product
from .models import Sale, SaleItem


class SaleItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = SaleItem
        fields = [
            'id', 'product', 'product_name', 'quantity',
            'buying_price', 'selling_price',
        ]
        read_only_fields = ['product_name', 'buying_price', 'selling_price']


class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True)
    customer_name = serializers.SerializerMethodField()

    class Meta:
        model = Sale
        fields = ['id', 'customer', 'customer_name', 'payment_method', 'created_at', 'items']
        read_only_fields = ['created_at']

    def get_customer_name(self, obj):
        return obj.customer.name if obj.customer else ''

    def validate(self, data):
        user = self.context['request'].user
        items = data.get('items', [])

        if not items:
            raise serializers.ValidationError('Add at least one item to the sale.')

        customer = data.get('customer')
        if customer and customer.owner != user:
            raise serializers.ValidationError('Unknown customer.')
        if data['payment_method'] == 'credit' and not customer:
            raise serializers.ValidationError('Choose a customer for a credit sale.')

        totals = {}
        for item in items:
            product = item.get('product')
            if product is None or product.owner != user:
                raise serializers.ValidationError('Unknown product.')
            if item['quantity'] <= 0:
                raise serializers.ValidationError('Quantity must be more than zero.')
            totals[product.id] = totals.get(product.id, 0) + item['quantity']

        for product_id, wanted in totals.items():
            product = Product.objects.get(pk=product_id)
            if wanted > product.quantity:
                raise serializers.ValidationError(
                    f'Not enough {product.name}: only {product.quantity} {product.unit} in stock.'
                )

        return data

    def create(self, validated_data):
        user = self.context['request'].user
        items = validated_data.pop('items')

        with transaction.atomic():
            sale = Sale.objects.create(owner=user, **validated_data)

            for item in items:
                product = Product.objects.select_for_update().get(pk=item['product'].pk)
                SaleItem.objects.create(
                    sale=sale,
                    product=product,
                    product_name=product.name,
                    quantity=item['quantity'],
                    buying_price=product.buying_price,
                    selling_price=product.selling_price,
                )
                product.quantity -= item['quantity']
                product.save()

        return sale