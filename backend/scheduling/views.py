from datetime import date

from catalog.models import MasterProfile, Service
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from users.permissions import IsMaster

from .models import WorkingHours
from .serializers import WorkingHoursSerializer
from .services import get_available_slots


class AvailableSlotsView(APIView):
    def get(self, request, master_id):
        service_id = request.query_params.get("service")
        date_str = request.query_params.get("date")

        if not service_id or not date_str:
            return Response(
                {"detail": "Service and date are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            day = date.fromisoformat(date_str)
        except ValueError:
            return Response(
                {"detail": "Invalid date format. Please use YYYY-MM-DD."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        master = get_object_or_404(MasterProfile, pk=master_id, is_active=True)
        service = get_object_or_404(Service, pk=service_id, is_active=True)

        if not master.services.filter(pk=service.pk).exists():
            return Response(
                {"detail": "Master does not provide this service"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        slots = get_available_slots(master, service, day)
        return Response([timezone.localtime(s).strftime("%H:%M") for s in slots])


class MyWorkingHoursListCreateView(generics.ListCreateAPIView):
    serializer_class = WorkingHoursSerializer
    permission_classes = [IsAuthenticated, IsMaster]  # noqa: RUF012

    def get_queryset(self):
        return WorkingHours.objects.filter(master__user=self.request.user)

    def perform_create(self, serializer):
        profile = MasterProfile.objects.filter(user=self.request.user).first()
        if profile is None:
            raise ValidationError("Master profile does not exist")
        serializer.save(master=profile)


class MyWorkingHoursDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = WorkingHoursSerializer
    permission_classes = [IsAuthenticated, IsMaster]  # noqa: RUF012

    def get_queryset(self):
        return WorkingHours.objects.filter(master__user=self.request.user)