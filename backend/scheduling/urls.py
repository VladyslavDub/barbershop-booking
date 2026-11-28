from django.urls import path

from .views import AvailableSlotsView

urlpatterns = [
    path("masters/<int:master_id>/slots/", AvailableSlotsView.as_view(), name="master-slots"),
]