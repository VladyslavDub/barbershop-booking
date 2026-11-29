from datetime import datetime, time

import pytest
from catalog.models import MasterProfile, Service
from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APIClient
from scheduling.models import WorkingHours
from users.models import User


@pytest.fixture(autouse=True)
def clear_cache():
    """Clear cache before each test to avoid interference."""
    cache.clear()

@pytest.fixture
def master(db):
    user = User.objects.create_user(
        email="master@test.com",
        password="StrongPass123!",
        role=User.Role.MASTER,
    )
    return MasterProfile.objects.create(user=user)


@pytest.fixture
def service(master):
    s = Service.objects.create(name="Haircut", price=400, duration_minutes=30)
    master.services.add(s)
    return s


@pytest.fixture
def client_user(db):
    return User.objects.create_user(
        email="client@test.com",
        password="StrongPass123!",
    )

@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def other_client(db):
    return User.objects.create_user(email="other@test.com", password="StrongPass123!")


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        email="admin@test.com", password="StrongPass123!", role=User.Role.ADMIN
    )


@pytest.fixture
def monday_hours(master):
    """Master works on Mondays 10:00-12:00."""
    return WorkingHours.objects.create(
        master=master, weekday=0, start_time=time(10, 0), end_time=time(12, 0)
    )


@pytest.fixture
def at():
    """Helper: at(11, 0) -> aware datetime on Monday 2030-01-07 (Kyiv)."""
    def _at(hour, minute=0):
        return timezone.make_aware(datetime(2030, 1, 7, hour, minute))
    return _at