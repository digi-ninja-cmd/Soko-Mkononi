from rest_framework import serializers

from .models import Customer, Payment


class CustomerSerializer(serializers.ModelSerializer):
    balance = serializers.SerializerMethodField()
    credit_total = serializers.SerializerMethodField()
    paid_total = serializers.SerializerMethodField()

    class Meta:
        model = Customer
        fields = ['id', 'name', 'phone', 'is_archived', 'credit_total', 'paid_total', 'balance']
        read_only_fields = ['is_archived']

    def get_balance(self, obj):
        return float(obj.balance())

    def get_credit_total(self, obj):
        return float(obj.credit_total())

    def get_paid_total(self, obj):
        return float(obj.paid_total())


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ['id', 'amount', 'method', 'created_at']
        read_only_fields = ['created_at']

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('Amount must be more than zero.')
        return value