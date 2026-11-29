from datetime import datetime, time, timedelta

from django.db.models import Count, Sum
from django.utils.timezone import make_aware

from .models import Appointment


def get_dashboard_stats(day_from, day_to):
    # межі періоду в київському часі: від початку day_from до кінця day_to
    start = make_aware(datetime.combine(day_from, time.min))
    end = make_aware(datetime.combine(day_to + timedelta(days=1), time.min))
    qs = Appointment.objects.filter(
        start_datetime__gte=start,
        start_datetime__lt=end,
    )

    total = qs.count()

    by_status = {
        row["status"]: row["count"]
        for row in qs.values("status").annotate(count=Count("id"))
    }

    revenue = qs.filter(status=Appointment.Status.COMPLETED).aggregate(
        total=Sum("price_at_booking")
    )["total"] or 0

    top_services = (
        qs.values("service__name")
        .annotate(count=Count("id"))
        .order_by("-count")[:5]
    )
    top_masters = (
        qs.values("master__user__first_name", "master__user__last_name")
        .annotate(count=Count("id"))
        .order_by("-count")[:5]
    )

    return {
        "period": {"from": day_from.isoformat(), "to": day_to.isoformat()},
        "appointments_total": total,
        "appointments_by_status": by_status,
        "revenue": str(revenue),
        "top_services": [
            {"name": row["service__name"], "count": row["count"]}
            for row in top_services
        ],
        "top_masters": [
            {
                "name": f"{row['master__user__first_name']} {row['master__user__last_name']}",
                "count": row["count"],
            }
            for row in top_masters
        ]
    }