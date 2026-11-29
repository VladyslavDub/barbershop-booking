from decimal import Decimal

import pytest

from bookings.models import Appointment

pytestmark = pytest.mark.django_db


def payload(master, service, start):
    return {"master": master.id, "service": service.id, "start_datetime": start.isoformat()}


def test_create_requires_authentication(api, master, service, at):
    response = api.post("/api/appointments/", payload(master, service, at(10)), format="json")
    assert response.status_code == 403


def test_master_cannot_create_appointment(api, master, service, monday_hours, at):
    api.force_authenticate(user=master.user)
    response = api.post("/api/appointments/", payload(master, service, at(10)), format="json")
    assert response.status_code == 403


def test_client_creates_appointment(api, master, service, monday_hours, client_user, at):
    api.force_authenticate(user=client_user)
    response = api.post("/api/appointments/", payload(master, service, at(10)), format="json")

    assert response.status_code == 201
    assert Appointment.objects.filter(client=client_user).count() == 1


def test_double_booking_returns_400(api, master, service, monday_hours, client_user, other_client, at):
    api.force_authenticate(user=client_user)
    api.post("/api/appointments/", payload(master, service, at(10)), format="json")

    api.force_authenticate(user=other_client)
    response = api.post("/api/appointments/", payload(master, service, at(10)), format="json")
    assert response.status_code == 400


def test_my_appointments_shows_only_own(api, master, service, client_user, other_client, at):
    Appointment.objects.create(client=client_user, master=master, service=service, start_datetime=at(10))
    Appointment.objects.create(client=other_client, master=master, service=service, start_datetime=at(11))

    api.force_authenticate(user=client_user)
    response = api.get("/api/appointments/mine/")

    assert response.status_code == 200
    assert len(response.data) == 1


def test_cancel_via_api(api, master, service, client_user, at):
    appt = Appointment.objects.create(client=client_user, master=master, service=service, start_datetime=at(10))
    api.force_authenticate(user=client_user)

    response = api.post(f"/api/appointments/{appt.id}/cancel/")

    assert response.status_code == 200
    assert response.data["status"] == "cancelled"


def test_cannot_cancel_other_clients_appointment_returns_404(api, master, service, client_user, other_client, at):
    appt = Appointment.objects.create(client=client_user, master=master, service=service, start_datetime=at(10))
    api.force_authenticate(user=other_client)

    response = api.post(f"/api/appointments/{appt.id}/cancel/")
    assert response.status_code == 404


def test_master_schedule_shows_own_appointments(api, master, service, client_user, at):
    Appointment.objects.create(client=client_user, master=master, service=service, start_datetime=at(10))
    api.force_authenticate(user=master.user)

    response = api.get("/api/master/schedule/?date=2030-01-07")

    assert response.status_code == 200
    assert len(response.data) == 1


def test_master_schedule_forbidden_for_client(api, client_user):
    api.force_authenticate(user=client_user)
    assert api.get("/api/master/schedule/?date=2030-01-07").status_code == 403


def test_master_schedule_requires_date(api, master):
    api.force_authenticate(user=master.user)
    assert api.get("/api/master/schedule/").status_code == 400


def test_dashboard_forbidden_for_client(api, client_user):
    api.force_authenticate(user=client_user)
    assert api.get("/api/admin/dashboard/").status_code == 403


def test_dashboard_revenue_counts_only_completed(api, master, service, client_user, admin_user, at):
    Appointment.objects.create(
        client=client_user, master=master, service=service, start_datetime=at(10),
        status=Appointment.Status.COMPLETED,
    )
    Appointment.objects.create(
        client=client_user, master=master, service=service, start_datetime=at(11),
        status=Appointment.Status.CANCELLED,
    )
    api.force_authenticate(user=admin_user)

    response = api.get("/api/admin/dashboard/?date_from=2030-01-01&date_to=2030-01-31")

    assert response.status_code == 200
    assert response.data["appointments_total"] == 2
    assert Decimal(response.data["revenue"]) == Decimal("400")  # noqa: FURB157


def test_dashboard_rejects_reversed_dates(api, admin_user):
    api.force_authenticate(user=admin_user)
    response = api.get("/api/admin/dashboard/?date_from=2030-02-01&date_to=2030-01-01")
    assert response.status_code == 400