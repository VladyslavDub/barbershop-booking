from datetime import date

import pytest
from bookings.models import Appointment

from scheduling.services import get_available_slots

MONDAY = date(2030, 1, 7)
pytestmark = pytest.mark.django_db


def labels(slots):
    return [s.strftime("%H:%M") for s in slots]


def test_slots_for_working_day(master, service, monday_hours):
    assert labels(get_available_slots(master, service, MONDAY)) == [
        "10:00", "10:30", "11:00", "11:30",
    ]


def test_no_slots_on_day_off(master, service, monday_hours):
    tuesday = date(2030, 1, 8)
    assert get_available_slots(master, service, tuesday) == []


def test_appointment_blocks_slot(master, service, monday_hours, client_user, at):
    Appointment.objects.create(
        client=client_user, master=master, service=service, start_datetime=at(11, 0)
    )
    assert labels(get_available_slots(master, service, MONDAY)) == ["10:00", "10:30", "11:30"]


def test_cancelled_appointment_does_not_block(master, service, monday_hours, client_user, at):
    Appointment.objects.create(
        client=client_user, master=master, service=service, start_datetime=at(11, 0),
        status=Appointment.Status.CANCELLED,
    )
    assert "11:00" in labels(get_available_slots(master, service, MONDAY))


def test_long_service_needs_enough_room(master, service, monday_hours):
    service.duration_minutes = 60
    service.save()
    # 10:00-12:00, послуга 60 хв: останній старт 11:00
    assert labels(get_available_slots(master, service, MONDAY)) == ["10:00", "10:30", "11:00"]