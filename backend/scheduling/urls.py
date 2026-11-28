from django.urls import path

from .views import (
    AvailableSlotsView,
    MyWorkingHoursDetailView,
    MyWorkingHoursListCreateView,
)

urlpatterns = [
    path("masters/<int:master_id>/slots/", AvailableSlotsView.as_view(), name="master-slots"),
    path("master/working-hours/", MyWorkingHoursListCreateView.as_view(), name="my-working-hours"),
    path("master/working-hours/<int:pk>/", MyWorkingHoursDetailView.as_view(), name="my-working-hours-detail"),
]