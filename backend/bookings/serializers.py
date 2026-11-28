from rest_framework import serializers

from .models import Appointment


class AppointmentCreateSerializer(serializers.Serializer):
    master = serializers.IntegerField()
    service = serializers.IntegerField()
    start_datetime = serializers.DateTimeField()


class AppointmentSerializer(serializers.ModelSerializer):
    master_name = serializers.CharField(source="master.user.get_full_name", read_only=True)
    service_name = serializers.CharField(source="service.name", read_only=True)

    class Meta:
        model = Appointment
        fields = [  # noqa: RUF012
            "id", "master", "master_name", "service", "service_name",
            "start_datetime", "end_datetime", "status", "price_at_booking",
        ]


class MasterAppointmentSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.get_full_name", read_only=True)
    client_phone = serializers.CharField(source="client.phone", read_only=True)
    service_name = serializers.CharField(source="service.name", read_only=True)

    class Meta:
        model = Appointment
        fields = [  # noqa: RUF012
            "id", "client_name", "client_phone", "service_name",
            "start_datetime", "end_datetime", "status", "notes",
        ]