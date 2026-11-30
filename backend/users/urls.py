from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminClientViewSet,
    CsrfView,
    DemoLoginView,
    LoginView,
    LogoutView,
    MeView,
    RegisterView,
)

router = DefaultRouter()
router.register("admin/clients", AdminClientViewSet, basename="admin-client")

urlpatterns = [
    path("auth/csrf/", CsrfView.as_view(), name="csrf"),
    path("auth/register/", RegisterView.as_view(), name="register"),
    path("auth/login/", LoginView.as_view(), name="login"),
    path("auth/demo-login/", DemoLoginView.as_view(), name="demo-login"),
    path("auth/logout/", LogoutView.as_view(), name="logout"),
    path("auth/me/", MeView.as_view(), name="me"),
    path("", include(router.urls)),
]