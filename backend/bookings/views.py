from catalog.models import Service
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from users.permissions import IsClient

from .models import Appointment
from .serializers import AppointmentCreateSerializer, AppointmentSerializer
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