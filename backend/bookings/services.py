from datetime import timedelta

from catalog.models import MasterProfile
from django.db import transaction
from django.utils import timezone
from scheduling.services import get_available_slots

from .models import Appointment

CANCELLATION_DEADLINE_HOURS = 2

class BookingError(Exception):
    """Raised when an appointment cannot be created."""


def create_appointment(*, client, master_id, service, start_datetime):
    with transaction.atomic():
        master = MasterProfile.objects.select_for_update().get(pk=master_id)

        if not master.is_active:
            raise BookingError("Master is not active")
        if not service.is_active:
            raise BookingError("Service is not active")
        if not master.services.filter(pk=service.pk).exists():
            raise BookingError("Master does not provide this service")

        local_start = timezone.localtime(start_datetime)
        available = get_available_slots(master, service, local_start.date())
        if start_datetime not in available:
            raise BookingError("Time slot is not available")

        return Appointment.objects.create(
            client=client,
            master=master,
            service=service,
            start_datetime=start_datetime,
        )

def cancel_appointment(*, appointment, user):
    if appointment.client_id != user.id:
        raise BookingError("This is not your appointment")  # не твій запис (на практиці view віддасть 404 раніше)
    if appointment.status != Appointment.Status.CONFIRMED:
        raise BookingError("You cannot cancel this appointment")  # запис не можна скасувати
    deadline = appointment.start_datetime - timedelta(hours=CANCELLATION_DEADLINE_HOURS)
    if timezone.now() > deadline:
        raise BookingError("Too late to cancel")
    appointment.status = Appointment.Status.CANCELLED
    appointment.cancelled_at = timezone.now()
    appointment.save(update_fields=["status", "cancelled_at"])
    return appointment    