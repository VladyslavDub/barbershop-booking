from rest_framework import generics, mixins, status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from users.permissions import IsAdminRole

from .models import MasterProfile, Service
from .serializers import (
    AdminMasterCreateSerializer,
    AdminMasterSerializer,
    AdminMasterUpdateSerializer,
    AdminServiceSerializer,
    MasterSerializer,
    ServiceSerializer,
)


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

class AdminMasterViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    queryset = (
        MasterProfile.objects.all()
        .select_related("user")
        .prefetch_related("services")
    )
    permission_classes = [IsAuthenticated, IsAdminRole]  # noqa: RUF012

    def get_serializer_class(self):
        if self.action == "create":
            return AdminMasterCreateSerializer
        if self.action in ("update", "partial_update"):
            return AdminMasterUpdateSerializer
        return AdminMasterSerializer   # було MasterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = serializer.save()
        return Response(AdminMasterSerializer(profile).data, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        profile = self.get_object()
        profile.is_active = False
        profile.save(update_fields=["is_active"])
        return Response(status=status.HTTP_204_NO_CONTENT)