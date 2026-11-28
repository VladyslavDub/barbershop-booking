from datetime import datetime, timedelta

from bookings.models import Appointment
from django.utils import timezone

from scheduling.models import WorkingHours

SLOT_STEP_MINUTES = 30


def get_available_slots(master, service, date):
    duration = timedelta(minutes=service.duration_minutes)
    step = timedelta(minutes=SLOT_STEP_MINUTES)
    now = timezone.now()
    tz = timezone.get_current_timezone()

    working_hours = WorkingHours.objects.filter(master=master, weekday=date.weekday())

    day_start = timezone.make_aware(datetime.combine(date, datetime.min.time()), tz)
    day_end = day_start + timedelta(days=1)
    busy = list(
        Appointment.objects.filter(
            master=master,
            start_datetime__lt=day_end,
            end_datetime__gt=day_start,
        ).exclude(status=Appointment.Status.CANCELLED)
    )

    slots = []
    for wh in working_hours:
        current = timezone.make_aware(datetime.combine(date, wh.start_time), tz)
        work_end = timezone.make_aware(datetime.combine(date, wh.end_time), tz)

        while current + duration <= work_end:
            slot_end = current + duration
            overlaps = any(current < a.end_datetime and slot_end > a.start_datetime for a in busy)
            if not overlaps and current > now:
                slots.append(current)
            current += step

    return slots