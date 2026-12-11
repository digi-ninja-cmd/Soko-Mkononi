from rest_framework import mixins, viewsets

from .models import Sale
from .serializers import SaleSerializer


class SaleViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = SaleSerializer

    def get_queryset(self):
        return (
            Sale.objects.filter(owner=self.request.user)
            .prefetch_related('items')
            .order_by('-created_at')
        )

# Create your views here.
