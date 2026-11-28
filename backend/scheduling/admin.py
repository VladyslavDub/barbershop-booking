from django.contrib import admin

from .models import WorkingHours


@admin.register(WorkingHours)
class WorkingHoursAdmin(admin.ModelAdmin):
    list_display = ("master", "weekday", "start_time", "end_time")
    list_filter = ("master", "weekday")