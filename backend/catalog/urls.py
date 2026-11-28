from django.urls import path

from .views import MasterListView, ServiceListView

urlpatterns = [
    path("services/", ServiceListView.as_view(), name="service-list"),
    path("masters/", MasterListView.as_view(), name="master-list"),
]