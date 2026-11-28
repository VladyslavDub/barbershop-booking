from catalog.models import MasterProfile
from django.core.exceptions import ValidationError
from django.db import models


class WorkingHours(models.Model):
    class Weekday(models.IntegerChoices):
        MONDAY = 0, "Monday"
        TUESDAY = 1, "Tuesday"
        WEDNESDAY = 2, "Wednesday"
        THURSDAY = 3, "Thursday"
        FRIDAY = 4, "Friday"
        SATURDAY = 5, "Saturday"
        SUNDAY = 6, "Sunday"

    master = models.ForeignKey(
        MasterProfile,
        on_delete=models.CASCADE,
        related_name="working_hourds",
    )
    weekday = models.PositiveSmallIntegerField(choices=Weekday.choices)
    start_time = models.TimeField()
    end_time = models.TimeField()

    class Meta:
        ordering = ["master", "weekday", "start_time"]  # noqa: RUF012
        verbose_name_plural = "working hours"
        constraints = [  # noqa: RUF012
            models.UniqueConstraint(
                fields=["master", "weekday", "start_time"],
                name="unique_master_weekday_start",
            ),
        ]

    def clean(self):
        if self.end_time <= self.start_time:
            raise ValidationError("End time must be after start time")

    def __str__(self):
        return f"{self.master} / {self.get_weekday_display()} {self.start_time}-{self.end_time}"