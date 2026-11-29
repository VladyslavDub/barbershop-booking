from django.db.models import Count
from rest_framework import filters, generics, mixins, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import User
from .permissions import IsAdminRole
from .serializers import AdminClientSerializer, RegisterSerializer


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]  # noqa: RUF012

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        data = serializer.data
        data["token"] = token.key
        return Response(data, status=status.HTTP_201_CREATED)

class AdminClientViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = AdminClientSerializer
    permission_classes = [IsAuthenticated, IsAdminRole]  # noqa: RUF012
    filter_backends = [filters.SearchFilter]  # noqa: RUF012
    search_fields = ["email", "first_name", "last_name", "phone"]  # noqa: RUF012
    http_method_names = ["get", "patch", "head", "options"]  # noqa: RUF012

    def get_queryset(self):
        return (
            User.objects.filter(role=User.Role.CLIENT)
            .annotate(appointments_count=Count("appointments"))
            .order_by("-date_joined")
        )