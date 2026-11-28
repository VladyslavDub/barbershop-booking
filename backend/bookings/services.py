from datetime import timedelta

from catalog.models import MasterProfile
from django.db import transaction
from django.utils import timezone
from scheduling.services import get_available_slots

from .models import Appointment


class BookingError(Exception):
    
def create_appointment(*, client, master_id, service, start_datetime):
    with transaction.atomic():
        # 1. Блокуємо рядок майстра, поки йде транзакція
        master = MasterProfile.objects.select_for_update().get(pk=master_id)

        # 2. Перевірки
        if not master.is_active:
            raise BookingError("Master is not active")
        if not service.is_active:
            raise BookingError("Service is not active")
        if not master.services.filter(pk=service.pk).exists():
            raise BookingError("Master does not provide this service")

        # 3. Чи вільний слот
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