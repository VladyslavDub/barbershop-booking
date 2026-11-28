from django.contrib import admin

from .models import MasterProfile, Service


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ("name", "price", "duration_minutes", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name",)

@admin.register(MasterProfile)
class MasterProfile(admin.ModelAdmin):
    list_display = ("__str__", "is_active")
    filter_horizontal = ("services",)
