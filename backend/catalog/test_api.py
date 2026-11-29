import pytest

from catalog.models import Service

pytestmark = pytest.mark.django_db


def test_public_services_hide_inactive(api, service):
    Service.objects.create(name="Hidden", price=100, duration_minutes=15, is_active=False)

    response = api.get("/api/services/")
    names = [row["name"] for row in response.data]

    assert "Haircut" in names
    assert "Hidden" not in names


def test_admin_services_forbidden_for_client(api, client_user):
    api.force_authenticate(user=client_user)
    assert api.get("/api/admin/services/").status_code == 403


def test_admin_delete_service_is_soft(api, admin_user, service):
    api.force_authenticate(user=admin_user)

    response = api.delete(f"/api/admin/services/{service.id}/")

    assert response.status_code == 204
    service.refresh_from_db()
    assert service.is_active is False


def test_admin_rejects_negative_price(api, admin_user):
    api.force_authenticate(user=admin_user)
    response = api.post(
        "/api/admin/services/",
        {"name": "Bad", "price": "-5", "duration_minutes": 20},
        format="json",
    )
    assert response.status_code == 400


def test_admin_creates_master_with_profile(api, admin_user, service):
    api.force_authenticate(user=admin_user)
    response = api.post(
        "/api/admin/masters/",
        {"email": "new.master@test.com", "password": "StrongPass123!",
         "first_name": "Ivan", "services": [service.id]},
        format="json",
    )
    assert response.status_code == 201

def test_admin_masters_list_exposes_is_active_and_email(api, admin_user, master):
    api.force_authenticate(user=admin_user)

    response = api.get("/api/admin/masters/")

    assert response.status_code == 200
    row = response.data[0]
    assert row["is_active"] is True
    assert row["email"] == master.user.email