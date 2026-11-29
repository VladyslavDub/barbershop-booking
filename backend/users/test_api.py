import pytest

from users.models import User

pytestmark = pytest.mark.django_db

PASSWORD = "StrongPass123!"


def login(api, email, password=PASSWORD):
    return api.post(
        "/api/auth/login/",
        {"email": email, "password": password},
        format="json",
    )


# ---------- Registration ----------

def test_register_creates_client_without_exposing_password(api):
    response = api.post(
        "/api/auth/register/",
        {"email": "new@test.com", "password": PASSWORD, "first_name": "New"},
        format="json",
    )

    assert response.status_code == 201
    assert "password" not in response.data
    assert "token" not in response.data
    assert response.data["role"] == "client"
    assert User.objects.get(email="new@test.com").role == User.Role.CLIENT


def test_register_logs_user_in(api):
    api.post(
        "/api/auth/register/",
        {"email": "new@test.com", "password": PASSWORD, "first_name": "New"},
        format="json",
    )
    assert api.get("/api/auth/me/").status_code == 200


def test_register_cannot_set_admin_role(api):
    api.post(
        "/api/auth/register/",
        {"email": "hacker@test.com", "password": PASSWORD, "role": "admin"},
        format="json",
    )
    assert User.objects.get(email="hacker@test.com").role == User.Role.CLIENT


def test_register_rejects_weak_password(api):
    response = api.post(
        "/api/auth/register/",
        {"email": "a@test.com", "password": "123"},
        format="json",
    )
    assert response.status_code == 400


def test_register_rejects_duplicate_email(api, client_user):
    response = api.post(
        "/api/auth/register/",
        {"email": client_user.email, "password": PASSWORD},
        format="json",
    )
    assert response.status_code == 400


# ---------- Login / logout / me ----------

def test_login_then_me(api, client_user):
    response = login(api, client_user.email)

    assert response.status_code == 200
    assert response.data["role"] == "client"

    me = api.get("/api/auth/me/")
    assert me.status_code == 200
    assert me.data["email"] == client_user.email


def test_login_wrong_password(api, client_user):
    assert login(api, client_user.email, "wrong").status_code == 400


def test_login_unknown_email(api):
    assert login(api, "nobody@test.com").status_code == 400


def test_blocked_client_cannot_login(api, client_user):
    client_user.is_active = False
    client_user.save()

    assert login(api, client_user.email).status_code == 400


def test_me_requires_authentication(api):
    assert api.get("/api/auth/me/").status_code == 403


def test_logout_ends_session(api, client_user):
    login(api, client_user.email)

    assert api.post("/api/auth/logout/").status_code == 204
    assert api.get("/api/auth/me/").status_code == 403


def test_logout_requires_authentication(api):
    assert api.post("/api/auth/logout/").status_code == 403


# ---------- Admin: clients ----------

def test_admin_clients_list_contains_only_clients(api, admin_user, client_user, master):
    api.force_authenticate(user=admin_user)

    response = api.get("/api/admin/clients/")

    assert response.status_code == 200
    emails = [row["email"] for row in response.data]
    assert client_user.email in emails
    assert master.user.email not in emails
    assert admin_user.email not in emails


def test_admin_clients_forbidden_for_client(api, client_user):
    api.force_authenticate(user=client_user)
    assert api.get("/api/admin/clients/").status_code == 403


def test_admin_clients_forbidden_for_master(api, master):
    api.force_authenticate(user=master.user)
    assert api.get("/api/admin/clients/").status_code == 403


def test_admin_can_block_client(api, admin_user, client_user):
    api.force_authenticate(user=admin_user)

    response = api.patch(
        f"/api/admin/clients/{client_user.id}/",
        {"is_active": False},
        format="json",
    )

    assert response.status_code == 200
    client_user.refresh_from_db()
    assert client_user.is_active is False


def test_admin_cannot_edit_client_personal_data(api, admin_user, client_user):
    api.force_authenticate(user=admin_user)
    original_email = client_user.email

    api.patch(
        f"/api/admin/clients/{client_user.id}/",
        {"email": "changed@test.com", "first_name": "Changed"},
        format="json",
    )

    client_user.refresh_from_db()
    assert client_user.email == original_email
    assert client_user.first_name != "Changed"


def test_admin_cannot_delete_client(api, admin_user, client_user):
    api.force_authenticate(user=admin_user)
    response = api.delete(f"/api/admin/clients/{client_user.id}/")
    assert response.status_code == 405