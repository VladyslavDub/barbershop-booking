from catalog.management.commands.seed_demo import DEMO_LOGINS
from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.db.models import Count
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import filters, generics, mixins, status, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import User
from .permissions import IsAdminRole
from .serializers import (
    AdminClientSerializer,
    LoginSerializer,
    RegisterSerializer,
    UserSerializer,
)


class CsrfView(APIView):
    """Sets the csrftoken cookie so the SPA can send it back in a header."""

    permission_classes = [AllowAny]  # noqa: RUF012
    authentication_classes = []  # noqa: RUF012

    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        return Response({"detail": "CSRF cookie set"})


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]  # noqa: RUF012

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        login(request, user)
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]  # noqa: RUF012
    authentication_classes = []  # noqa: RUF012
    throttle_classes = [ScopedRateThrottle]  # noqa: RUF012
    throttle_scope = "login"  # noqa: RUF012

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate(
            request,
            username=serializer.validated_data["email"],
            password=serializer.validated_data["password"],
        )
        if user is None:
            return Response(
                {"detail": "Invalid email or password"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        login(request, user)
        return Response(UserSerializer(user).data)


class DemoLoginView(APIView):
    """One-click login into a seeded demo account. Works only with DEMO_MODE on.

    GET tells the frontend whether to show the demo buttons;
    POST {"role": "client" | "master" | "admin"} logs in as that demo user.
    """

    permission_classes = [AllowAny]  # noqa: RUF012
    authentication_classes = []  # noqa: RUF012
    throttle_classes = [ScopedRateThrottle]  # noqa: RUF012
    throttle_scope = "login"  # noqa: RUF012

    def get_throttles(self):
        # Only logging in is rate limited; the status check is not.
        return super().get_throttles() if self.request.method == "POST" else []

    def get(self, request):
        return Response({"enabled": settings.DEMO_MODE, "roles": list(DEMO_LOGINS)})

    def post(self, request):
        if not settings.DEMO_MODE:
            return Response(status=status.HTTP_404_NOT_FOUND)
        email = DEMO_LOGINS.get(request.data.get("role"))
        if email is None:
            return Response({"detail": "Unknown demo role"}, status=status.HTTP_400_BAD_REQUEST)
        user = User.objects.filter(email=email, is_active=True).first()
        if user is None:
            return Response(
                {"detail": "Demo data is not loaded"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        login(request, user, backend="django.contrib.auth.backends.ModelBackend")
        return Response(UserSerializer(user).data)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]  # noqa: RUF012

    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    permission_classes = [IsAuthenticated]  # noqa: RUF012

    def get(self, request):
        return Response(UserSerializer(request.user).data)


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