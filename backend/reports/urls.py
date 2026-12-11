from django.urls import path
from . import views, report_views

urlpatterns = [
    path('dashboard/', views.dashboard_view),
    path('reports/', report_views.report_view),
]