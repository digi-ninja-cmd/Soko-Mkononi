from rest_framework.routers import DefaultRouter
from .views import ExpenseViewSet, SpoilageViewSet

router = DefaultRouter()
router.register('expenses', ExpenseViewSet, basename='expense')
router.register('spoilage', SpoilageViewSet, basename='spoilage')

urlpatterns = router.urls