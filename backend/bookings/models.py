from datetime import timedelta

from catalog.models import MasterProfile, Service
from django.conf import settings
from django.db import models


class Appointment(models.Model):
    class Status(models.TextChoices):
        CONFIRMED = "confirmed", "Confirmed"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"
        NO_SHOW = "no_show", "No show"

    client = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="appointments",
    )
    master = models.ForeignKey(
        MasterProfile,
        on_delete=models.PROTECT,
        related_name="appointments",
    )
    service = models.ForeignKey(
        Service,
        on_delete=models.PROTECT,
        related_name="appointments",
    )
    start_datetime = models.DateTimeField()
    end_datetime = models.DateTimeField()
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.CONFIRMED,
    )
    price_at_booking = models.DecimalField(max_digits=8, decimal_places=2)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-start_datetime"]  # noqa: RUF012
        indexes = [  # noqa: RUF012
            models.Index(fields=["master", "start_datetime"]),
        ]

    def save(self, *args, **kwargs):
        if self.end_datetime is None:
            self.end_datetime = self.start_datetime + timedelta(minutes=self.service.duration_minutes)
        if self.price_at_booking is None:
            self.price_at_booking = self.service.price
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.client} -> {self.master} at {self.start_datetime:%Y-%m-%d %H:%M}"