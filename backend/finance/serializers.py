from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from inventory.models import Product
from .models import Expense, Spoilage


class ExpenseSerializer(serializers.ModelSerializer):
    category_label = serializers.CharField(source='get_category_display', read_only=True)

    class Meta:
        model = Expense
        fields = [
            'id', 'category', 'category_label', 'description',
            'quantity', 'unit_price', 'amount', 'created_at',
        ]
        read_only_fields = ['created_at']
        extra_kwargs = {'amount': {'required': False}}

    def validate(self, data):
        quantity = data.get('quantity', 1)
        unit_price = data.get('unit_price', 0)
        amount = data.get('amount')

        if quantity <= 0:
            raise serializers.ValidationError('Quantity must be more than zero.')
        if unit_price < 0:
            raise serializers.ValidationError('Price each cannot be negative.')
        if not unit_price and (amount is None or amount <= 0):
            raise serializers.ValidationError('Enter an amount more than zero.')

        return data


class SpoilageSerializer(serializers.ModelSerializer):
    input_unit = serializers.ChoiceField(
        choices=['unit', 'piece'], write_only=True, required=False, default='unit'
    )

    class Meta:
        model = Spoilage
        fields = [
            'id', 'product', 'product_name', 'quantity', 'input_unit',
            'entered_as', 'loss_amount', 'created_at',
        ]
        read_only_fields = ['product_name', 'entered_as', 'loss_amount', 'created_at']

    def validate(self, data):
        user = self.context['request'].user
        product = data.get('product')
        quantity = data.get('quantity')
        input_unit = data.get('input_unit', 'unit')

        if product is None or product.owner != user:
            raise serializers.ValidationError('Unknown product.')
        if quantity is None or quantity <= 0:
            raise serializers.ValidationError('Quantity must be more than zero.')

        entered_as = ''
        if input_unit == 'piece' and product.unit != 'piece':
            if not product.pieces_per_unit:
                raise serializers.ValidationError(
                    f'Set how many pieces make 1 {product.unit} of {product.name} in Inventory first.'
                )
            entered_as = f'{float(quantity):g} pieces'
            quantity = (quantity / product.pieces_per_unit).quantize(Decimal('0.01'))
            if quantity <= 0:
                raise serializers.ValidationError('That amount is too small to record.')
            data['quantity'] = quantity

        if quantity > product.quantity:
            raise serializers.ValidationError(
                f'Not enough {product.name}: only {product.quantity} {product.unit} in stock.'
            )

        data['entered_as'] = entered_as
        return data

    def create(self, validated_data):
        user = self.context['request'].user

        with transaction.atomic():
            product = Product.objects.select_for_update().get(pk=validated_data['product'].pk)
            quantity = validated_data['quantity']

            spoilage = Spoilage.objects.create(
                owner=user,
                product=product,
                product_name=product.name,
                quantity=quantity,
                entered_as=validated_data.get('entered_as', ''),
                loss_amount=quantity * product.buying_price,
            )
            product.quantity -= quantity
            product.save()

        return spoilage