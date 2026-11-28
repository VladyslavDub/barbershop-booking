from rest_framework import generics

from .models import MasterProfile, Service
from .serializers import MasterSerializer, ServiceSerializer


class ServiceListView(generics.ListAPIView):
    serializer_class = ServiceSerializer

    def get_queryset(self):
        return Service.objects.filter(is_active=True)


class MasterListView(generics.ListAPIView):
    serializer_class = MasterSerializer

    def get_queryset(self):
        return (
            MasterProfile.objects.filter(is_active=True)
            .select_related("user")
            .prefetch_related("services")
        )