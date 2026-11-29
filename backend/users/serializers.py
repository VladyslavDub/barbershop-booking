from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import User


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])

    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "phone", "password"]  # noqa: RUF012

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)

class AdminClientSerializer(serializers.ModelSerializer):
    appointments_count = serializers.IntegerField(read_only=True)
    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "phone", "is_active", "date_joined", "appointments_count"]  # noqa: RUF012
        read_only_fields = ["id", "email", "first_name", "last_name", "phone", "date_joined", "appointments_count"]  # noqa: RUF012


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "phone", "role"]  # noqa: RUF012
        read_only_fields = fields


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)