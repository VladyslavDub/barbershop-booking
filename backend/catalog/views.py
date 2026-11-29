from rest_framework import generics, status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from users.permissions import IsAdminRole

from .models import MasterProfile, Service
from .serializers import AdminServiceSerializer, MasterSerializer, ServiceSerializer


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

class AdminServiceViewSet(viewsets.ModelViewSet):
    queryset = Service.objects.all()
    serializer_class = AdminServiceSerializer
    permission_classes = [IsAuthenticated, IsAdminRole]  # noqa: RUF012

    def destroy(self, request, *args, **kwargs):
        service = self.get_object()
        service.is_active = False
        service.save(update_fields=["is_active"])
        return Response(status=status.HTTP_204_NO_CONTENT)