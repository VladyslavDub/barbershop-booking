from rest_framework import serializers

from .models import MasterProfile, Service


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = ["id", "name", "description", "price", "duration_minutes"]  # noqa: RUF012

class MasterSerializer(serializers.ModelSerializer):
    first_name = serializers.CharField(source="user.first_name", read_only=True)
    last_name = serializers.CharField(source="user.last_name", read_only=True)
    services = ServiceSerializer(many=True, read_only=True)


    class Meta:
        model = MasterProfile
        fields = ["id", "first_name", "last_name", "bio", "photo", "services"]  # noqa: RUF012