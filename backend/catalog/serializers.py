from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from users.models import User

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

class AdminMasterSerializer(MasterSerializer):
    email = serializers.EmailField(source="user.email", read_only=True)

    class Meta(MasterSerializer.Meta):
        fields = [*MasterSerializer.Meta.fields, "email", "is_active"]  # noqa: RUF012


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


class AdminMasterCreateSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, validators=[validate_password])
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    bio = serializers.CharField(required=False, allow_blank=True)
    services = serializers.PrimaryKeyRelatedField(
        queryset=Service.objects.all(), many=True, required=False
    )

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Email is already taken")
        return value

    @transaction.atomic
    def create(self, validated_data):
        services = validated_data.pop("services", [])
        bio = validated_data.pop("bio", "")
        user = User.objects.create_user(
            role=User.Role.MASTER,
            **validated_data,
        )
        profile = MasterProfile.objects.create(user=user, bio=bio)
        profile.services.set(services)
        return profile

class AdminMasterUpdateSerializer(serializers.ModelSerializer):
    services = serializers.PrimaryKeyRelatedField(
        queryset=Service.objects.all(), many=True, required=False
    )

    class Meta:
        model = MasterProfile
        fields = ["bio", "photo", "services", "is_active"]  # noqa: RUF012

