from catalog.models import MasterProfile
from rest_framework import serializers

from .models import WorkingHours


class WorkingHoursSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkingHours
        fields = ['id', 'weekday', 'start_time', 'end_time']  # noqa: RUF012

    def validate(self, attrs):
        start = attrs.get('start_time', getattr(self.instance, 'start_time', None))
        end = attrs.get('end_time', getattr(self.instance, 'end_time', None))

        if start is not None and end is not None and end <= start:
            raise serializers.ValidationError("End time must be after start time.")

        master = MasterProfile.objects.filter(user=self.context["request"].user).first()
        if master is None:
            raise serializers.ValidationError("Master profile does not exist")
        weekday = attrs.get("weekday", getattr(self.instance, "weekday", None))

        overlapping = WorkingHours.objects.filter(
            master=master,
            weekday=weekday,
            start_time__lt=end,
            end_time__gt=start,
            )
        if self.instance:
            overlapping = overlapping.exclude(pk=self.instance.pk)
        if overlapping.exists():
            raise serializers.ValidationError("Interval overlaps with existing working hours")
        
        return attrs