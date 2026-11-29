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


class AdminServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = ["id", "name", "description", "price", "duration_minutes", "is_active"]  # noqa: RUF012

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("Price must be positive")
        return value

    def validate_duration_minutes(self, value):
        if value <= 0:
            raise serializers.ValidationError("Duration must be positive")
        return value