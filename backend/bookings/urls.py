from django.urls import path

from .views import (
    AdminDashboardView,
    AppointmentCancelView,
    AppointmentCreateView,
    MasterScheduleView,
    MyAppointmentsView,
)

urlpatterns = [
    path("appointments/", AppointmentCreateView.as_view(), name="appointment-create"),
    path("appointments/mine/", MyAppointmentsView.as_view(), name="appointment-mine"),
    path("appointments/<int:pk>/cancel/", AppointmentCancelView.as_view(), name="appointment-cancel"),
    path("master/schedule/", MasterScheduleView.as_view(), name="master-schedule"),
    path("admin/dashboard/", AdminDashboardView.as_view(), name="admin-dashboard"),
]