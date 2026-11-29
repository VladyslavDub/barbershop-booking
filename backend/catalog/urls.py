from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminMasterViewSet,
    AdminServiceViewSet,
    MasterListView,
    ServiceListView,
)

router = DefaultRouter()
router.register("admin/services", AdminServiceViewSet, basename="admin-service")
router.register("admin/masters", AdminMasterViewSet, basename="admin-master")

urlpatterns = [
    path("services/", ServiceListView.as_view(), name="service-list"),
    path("masters/", MasterListView.as_view(), name="master-list"),
    path("", include(router.urls)),
]