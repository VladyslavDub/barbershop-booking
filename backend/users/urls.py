from django.urls import include, path
from rest_framework.authtoken.views import obtain_auth_token
from rest_framework.routers import DefaultRouter

from .views import AdminClientViewSet, RegisterView

router = DefaultRouter()
router.register("admin/clients", AdminClientViewSet, basename="admin-client")

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="register"),
    path("auth/login/", obtain_auth_token, name="login"),
    path("", include(router.urls)),
]