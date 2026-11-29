from datetime import timedelta

import pytest
from catalog.models import Service
from django.utils import timezone

from bookings.models import Appointment
from bookings.services import BookingError, cancel_appointment, create_appointment

pytestmark = pytest.mark.django_db


def book(client, master, service, start):
    return create_appointment(
        client=client, master_id=master.id, service=service, start_datetime=start
    )


def test_create_appointment_success(master, service, monday_hours, client_user, at):
    appt = book(client_user, master, service, at(10, 0))

    assert appt.status == Appointment.Status.CONFIRMED
    assert appt.end_datetime == at(10, 30)
    assert appt.price_at_booking == service.price


def test_double_booking_is_rejected(master, service, monday_hours, client_user, other_client, at):
    book(client_user, master, service, at(10, 0))
    with pytest.raises(BookingError):
        book(other_client, master, service, at(10, 0))


def test_overlapping_booking_is_rejected(master, service, monday_hours, client_user, other_client, at):
    book(client_user, master, service, at(10, 0))
    service.duration_minutes = 60
    service.save()
    with pytest.raises(BookingError):
        book(other_client, master, service, at(10, 0))


def test_booking_outside_working_hours_is_rejected(master, service, monday_hours, client_user, at):
    with pytest.raises(BookingError):
        book(client_user, master, service, at(15, 0))


def test_inactive_service_is_rejected(master, service, monday_hours, client_user, at):
    service.is_active = False
    service.save()
    with pytest.raises(BookingError):
        book(client_user, master, service, at(10, 0))


def test_inactive_master_is_rejected(master, service, monday_hours, client_user, at):
    master.is_active = False
    master.save()
    with pytest.raises(BookingError):
        book(client_user, master, service, at(10, 0))


def test_master_must_provide_service(master, monday_hours, client_user, at):
    foreign = Service.objects.create(name="Coloring", price=900, duration_minutes=30)
    with pytest.raises(BookingError):
        book(client_user, master, foreign, at(10, 0))


def test_price_is_frozen_after_price_change(master, service, monday_hours, client_user, at):
    appt = book(client_user, master, service, at(10, 0))
    service.price = 999
    service.save()
    appt.refresh_from_db()
    assert appt.price_at_booking == 400


def test_cancel_appointment_success(master, service, monday_hours, client_user, at):
    appt = book(client_user, master, service, at(10, 0))
    cancel_appointment(appointment=appt, user=client_user)

    appt.refresh_from_db()
    assert appt.status == Appointment.Status.CANCELLED
    assert appt.cancelled_at is not None


def test_cannot_cancel_too_late(master, service, client_user):
    appt = Appointment.objects.create(
        client=client_user, master=master, service=service,
        start_datetime=timezone.now() + timedelta(hours=1),
    )
    with pytest.raises(BookingError):
        cancel_appointment(appointment=appt, user=client_user)


def test_cannot_cancel_someone_elses_appointment(master, service, client_user, other_client, at):
    appt = Appointment.objects.create(
        client=client_user, master=master, service=service, start_datetime=at(10, 0)
    )
    with pytest.raises(BookingError):
        cancel_appointment(appointment=appt, user=other_client)


def test_cannot_cancel_twice(master, service, monday_hours, client_user, at):
    appt = book(client_user, master, service, at(10, 0))
    cancel_appointment(appointment=appt, user=client_user)
    with pytest.raises(BookingError):
        cancel_appointment(appointment=appt, user=client_user)