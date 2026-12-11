from django.db import transaction
from rest_framework import mixins, viewsets

from inventory.models import Product
from .models import Expense, Spoilage
from .serializers import ExpenseSerializer, SpoilageSerializer


class ExpenseViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = ExpenseSerializer

    def get_queryset(self):
        return Expense.objects.filter(owner=self.request.user).order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class SpoilageViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = SpoilageSerializer

    def get_queryset(self):
        return Spoilage.objects.filter(owner=self.request.user).order_by('-created_at')

    def perform_destroy(self, instance):
        # Deleting a record by mistake gives the stock back
        with transaction.atomic():
            if instance.product_id:
                product = Product.objects.select_for_update().get(pk=instance.product_id)
                product.quantity += instance.quantity
                product.save()
            instance.delete()