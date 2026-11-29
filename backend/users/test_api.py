import pytest

from users.models import User

pytestmark = pytest.mark.django_db


def test_register_creates_client_without_exposing_password(api):
    response = api.post(
        "/api/auth/register/",
        {"email": "new@test.com", "password": "StrongPass123!", "first_name": "New"},
        format="json",
    )

    assert response.status_code == 201
    assert "password" not in response.data
    assert "token" in response.data
    assert User.objects.get(email="new@test.com").role == User.Role.CLIENT


def test_register_cannot_set_admin_role(api):
    api.post(
        "/api/auth/register/",
        {"email": "hacker@test.com", "password": "StrongPass123!", "role": "admin"},
        format="json",
    )
    assert User.objects.get(email="hacker@test.com").role == User.Role.CLIENT


def test_register_rejects_weak_password(api):
    response = api.post("/api/auth/register/", {"email": "a@test.com", "password": "123"}, format="json")
    assert response.status_code == 400


def test_register_rejects_duplicate_email(api, client_user):
    response = api.post(
        "/api/auth/register/",
        {"email": client_user.email, "password": "StrongPass123!"},
        format="json",
    )
    assert response.status_code == 400


def test_blocked_client_cannot_use_api(api, client_user):
    client_user.is_active = False
    client_user.save()
    api.force_authenticate(user=client_user)
    # force_authenticate обходить перевірку токена, тому тестуємо логін
    response = api.post(
        "/api/auth/login/", {"username": client_user.email, "password": "StrongPass123!"}, format="json"
    )
    assert response.status_code == 400


def test_admin_clients_list_contains_only_clients(api, admin_user, client_user, master):
    api.force_authenticate(user=admin_user)
    response = api.get("/api/admin/clients/")

    assert response.status_code == 200
    emails = [row["email"] for row in response.data["results"] if "results" in response.data] \
        if isinstance(response.data, dict) else [row["email"] for row in response.data]
    assert client_user.email in emails
    assert master.user.email not in emails
    assert admin_user.email not in emails