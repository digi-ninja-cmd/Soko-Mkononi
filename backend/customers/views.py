from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import Customer
from .serializers import CustomerSerializer, PaymentSerializer


class CustomerViewSet(viewsets.ModelViewSet):
    serializer_class = CustomerSerializer

    def get_queryset(self):
        customers = Customer.objects.filter(owner=self.request.user).order_by('name')
        if self.action == 'list':
            wanted = self.request.query_params.get('archived') == 'true'
            customers = customers.filter(is_archived=wanted)
        return customers

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def perform_destroy(self, instance):
        if instance.balance() > 0:
            raise ValidationError({
                'error': f'{instance.name} still owes KSh {instance.balance():,.0f}, so they cannot be deleted yet.'
            })
        instance.delete()

    @action(detail=True, methods=['post'])
    def archive(self, request, pk=None):
        customer = self.get_object()
        if customer.balance() > 0:
            raise ValidationError({
                'error': f'{customer.name} still owes KSh {customer.balance():,.0f}, so they cannot be archived yet.'
            })
        customer.is_archived = True
        customer.save()
        return Response(self.get_serializer(customer).data)

    @action(detail=True, methods=['post'])
    def unarchive(self, request, pk=None):
        customer = self.get_object()
        customer.is_archived = False
        customer.save()
        return Response(self.get_serializer(customer).data)

    @action(detail=True, methods=['post'])
    def payments(self, request, pk=None):
        customer = self.get_object()
        serializer = PaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        if serializer.validated_data['amount'] > customer.balance():
            raise ValidationError({
                'error': f'{customer.name} only owes KSh {customer.balance():,.0f}.'
            })

        serializer.save(owner=request.user, customer=customer)
        return Response(self.get_serializer(customer).data, status=201)

# Create your views here.
