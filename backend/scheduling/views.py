from datetime import date

from catalog.models import MasterProfile, Service
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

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
        return Response([s.strftime("%H:%M") for s in slots])