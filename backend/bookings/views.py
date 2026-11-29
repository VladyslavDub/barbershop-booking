from datetime import date, datetime, timedelta

from catalog.models import Service
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from users.permissions import IsAdminRole, IsClient, IsMaster

from .analytics import get_dashboard_stats
from .models import Appointment
from .serializers import (
    AppointmentCreateSerializer,
    AppointmentSerializer,
    MasterAppointmentSerializer,
)
from .services import BookingError, cancel_appointment, create_appointment


class MyAppointmentsView(generics.ListAPIView):
    serializer_class = AppointmentSerializer
    permission_classes = [IsAuthenticated, IsClient]  # noqa: RUF012

    def get_queryset(self):
        return (
            Appointment.objects.filter(client=self.request.user)
            .select_related("master__user", "service")
        )


class AppointmentCreateView(APIView):
    permission_classes = [IsAuthenticated, IsClient]  # noqa: RUF012

    def post(self, request):
        serializer = AppointmentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        service = get_object_or_404(Service, pk=data["service"])

        try:
            appointment = create_appointment(
                client=request.user,
                master_id=data["master"],
                service=service,
                start_datetime=data["start_datetime"],
            )
        except BookingError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(AppointmentSerializer(appointment).data, status=status.HTTP_201_CREATED)


class AppointmentCancelView(APIView):
    permission_classes = [IsAuthenticated, IsClient]  # noqa: RUF012

    def post(self, request, pk):
        appointment = get_object_or_404(Appointment, pk=pk, client=request.user)
        try:
            cancel_appointment(appointment=appointment, user=request.user)
        except BookingError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(AppointmentSerializer(appointment).data)


class MasterScheduleView(APIView):
    permission_classes = [IsAuthenticated, IsMaster]  # noqa: RUF012

    def get(self, request):
        date_str = request.query_params.get("date")
        if not date_str:
            raise ValidationError("Date parameter is required")
        try:
            day = date.fromisoformat(date_str)
        except ValueError:
            raise ValidationError("Wrong date format")

        tz = timezone.get_current_timezone()
        day_start = timezone.make_aware(datetime.combine(day, datetime.min.time()), tz)
        day_end = day_start + timedelta(days=1)

        appointments = (
            Appointment.objects.filter(
                master__user=request.user,
                start_datetime__gte=day_start,
                start_datetime__lt=day_end,
            )
            .select_related("client", "service")
            .order_by("start_datetime")
        )
        return Response(MasterAppointmentSerializer(appointments, many=True).data)


class AdminDashboardView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]  # noqa: RUF012

    def get(self, request):
        today = timezone.localdate()

        date_from_str = request.query_params.get("date_from")
        date_to_str = request.query_params.get("date_to")

        try:
            day_from = date.fromisoformat(date_from_str) if date_from_str else today.replace(day=1)
            day_to = date.fromisoformat(date_to_str) if date_to_str else today
        except ValueError:
            raise ValidationError("Invalid date format, use YYYY-MM-DD") from None

        if day_from > day_to:
            raise ValidationError("date_from cannot be after date_to")
        return Response(get_dashboard_stats(day_from, day_to))