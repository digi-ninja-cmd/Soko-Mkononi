from django.urls import path
from . import views

urlpatterns = [
    path('mpesa/stk-push/', views.stk_push),
    path('mpesa/status/<int:payment_id>/', views.status),
    path('mpesa/simulate/<int:payment_id>/', views.simulate),
    path('mpesa/callback/<str:secret>/', views.callback),
]