import pytest
from bookings.models import Appointment
from catalog.models import MasterProfile
from django.core.management import call_command

from users.models import User

pytestmark = pytest.mark.django_db


@pytest.fixture
def demo_data():
    call_command("seed_demo", verbosity=0)


# ---------- Demo login ----------

def test_demo_login_is_disabled_by_default(api, demo_data, settings):
    settings.DEMO_MODE = False

    assert api.get("/api/auth/demo-login/").data["enabled"] is False
    response = api.post("/api/auth/demo-login/", {"role": "client"}, format="json")

    assert response.status_code == 404
    assert api.get("/api/auth/me/").status_code == 403


@pytest.mark.parametrize(
    ("role", "email"),
    [
        ("client", "anna@demo.com"),
        ("master", "ivan.master@demo.com"),
        ("admin", "owner@demo.com"),
    ],
)
def test_demo_login_logs_in_as_role(api, demo_data, settings, role, email):
    settings.DEMO_MODE = True

    response = api.post("/api/auth/demo-login/", {"role": role}, format="json")

    assert response.status_code == 200
    assert response.data["role"] == role
    assert api.get("/api/auth/me/").data["email"] == email


def test_demo_login_rejects_unknown_role(api, demo_data, settings):
    settings.DEMO_MODE = True

    response = api.post("/api/auth/demo-login/", {"role": "superuser"}, format="json")

    assert response.status_code == 400


def test_demo_login_without_demo_data(api, settings):
    settings.DEMO_MODE = True

    response = api.post("/api/auth/demo-login/", {"role": "client"}, format="json")

    assert response.status_code == 503


# ---------- seed_demo ----------

def test_seed_demo_creates_owner_masters_and_appointments(demo_data):
    assert User.objects.get(email="owner@demo.com").role == User.Role.ADMIN
    assert MasterProfile.objects.filter(user__email__endswith="@demo.com").count() == 3
    assert Appointment.objects.exists()


def test_seed_demo_reset_restores_changed_demo_data(demo_data):
    User.objects.filter(email="anna@demo.com").update(is_active=False)

    call_command("seed_demo", "--reset", verbosity=0)

    assert User.objects.get(email="anna@demo.com").is_active is True
    assert User.objects.filter(email="owner@demo.com").count() == 1


def test_seed_demo_reset_keeps_real_users(demo_data):
    real = User.objects.create_user(email="real@client.com", password="StrongPass123!")

    call_command("seed_demo", "--reset", verbosity=0)

    assert User.objects.filter(pk=real.pk).exists()
