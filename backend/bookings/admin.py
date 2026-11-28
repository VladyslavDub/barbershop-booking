from django.contrib import admin

from .models import Appointment


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ("client", "master", "service", "start_datetime", "status")
    list_filter = ("status", "master")
    date_hierarchy = "start_datetime"
    readonly_fields = ("end_datetime", "price_at_booking", "created_at", "cancelled_at")