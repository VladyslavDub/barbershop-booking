import random
from datetime import datetime, time, timedelta

from bookings.models import Appointment
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from scheduling.models import WorkingHours
from users.models import User

from catalog.models import MasterProfile, Service

PASSWORD = "DemoPass123!"
DEMO_DOMAIN = "@demo.com"

# Shop owner account for the admin panel demo.
ADMIN = ("owner@demo.com", "Olena", "Owner")

# Accounts used by the one-click demo login (see users.views.DemoLoginView).
DEMO_LOGINS = {
    "client": "anna@demo.com",
    "master": "ivan.master@demo.com",
    "admin": ADMIN[0],
}

SERVICES = [
    ("Men's haircut", "Classic scissors or clipper cut", 400, 30),
    ("Beard trim", "Shaping and trimming", 250, 20),
    ("Haircut + beard", "Full combo", 600, 50),
    ("Kids haircut", "For clients under 12", 300, 30),
    ("Hot towel shave", "Traditional straight razor shave", 450, 40),
]

# email, first name, last name, bio, indexes of services from SERVICES
MASTERS = [
    ("ivan.master@demo.com", "Ivan", "Petrenko", "10 years of experience, fades and classics", [0, 1, 2, 4]),
    ("oleg.master@demo.com", "Oleg", "Shevchenko", "Beard specialist", [1, 2, 4]),
    ("max.master@demo.com", "Max", "Kovalenko", "Kids and modern cuts", [0, 3, 2]),
]

CLIENTS = [
    ("anna@demo.com", "Anna", "Melnyk"),
    ("dmytro@demo.com", "Dmytro", "Bondar"),
    ("sofia@demo.com", "Sofia", "Tkachenko"),
    ("andriy@demo.com", "Andriy", "Savchenko"),
    ("kateryna@demo.com", "Kateryna", "Lysenko"),
    ("taras@demo.com", "Taras", "Moroz"),
]


class Command(BaseCommand):
    help = "Fill the database with demo data (idempotent). Use --clear to remove it."

    def add_arguments(self, parser):
        parser.add_argument(
            "--clear",
            action="store_true",
            help="Delete demo data (users with @demo.com emails) instead of creating it",
        )
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Delete demo data and create it again (fresh dates, undo visitors' changes)",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if options["clear"] or options["reset"]:
            self._clear()
            if options["clear"]:
                return

        random.seed(42)

        services = self._create_services()
        masters = self._create_masters(services)
        clients = self._create_clients()
        self._create_admin()

        if not Appointment.objects.filter(client__in=clients).exists():
            self._create_appointments(masters, clients)

        self.stdout.write(self.style.SUCCESS("Demo data ready."))
        self.stdout.write(
            f"Owner: {ADMIN[0]}, masters: *.master{DEMO_DOMAIN}, clients: *{DEMO_DOMAIN}, password: {PASSWORD}"
        )

    # ---------- create ----------

    def _create_services(self):
        services = []
        for name, description, price, minutes in SERVICES:
            service, _ = Service.objects.get_or_create(
                name=name,
                defaults={
                    "description": description,
                    "price": price,
                    "duration_minutes": minutes,
                },
            )
            services.append(service)
        return services

    def _create_masters(self, services):
        masters = []
        for email, first, last, bio, service_idx in MASTERS:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "first_name": first,
                    "last_name": last,
                    "role": User.Role.MASTER,
                },
            )
            if created:
                user.set_password(PASSWORD)
                user.save()

            profile, _ = MasterProfile.objects.get_or_create(user=user, defaults={"bio": bio})
            profile.services.set([services[i] for i in service_idx])
            masters.append(profile)

            # Mon-Fri 10-14 and 15-19, Saturday 10-16
            if not WorkingHours.objects.filter(master=profile).exists():
                for weekday in range(5):
                    WorkingHours.objects.create(
                        master=profile, weekday=weekday, start_time=time(10), end_time=time(14)
                    )
                    WorkingHours.objects.create(
                        master=profile, weekday=weekday, start_time=time(15), end_time=time(19)
                    )
                WorkingHours.objects.create(
                    master=profile, weekday=5, start_time=time(10), end_time=time(16)
                )
        return masters

    def _create_clients(self):
        clients = []
        for email, first, last in CLIENTS:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "first_name": first,
                    "last_name": last,
                    "phone": f"+3805012345{random.randint(10, 99)}",
                },
            )
            if created:
                user.set_password(PASSWORD)
                user.save()
            clients.append(user)
        return clients

    def _create_admin(self):
        email, first, last = ADMIN
        user, created = User.objects.get_or_create(
            email=email,
            defaults={"first_name": first, "last_name": last, "role": User.Role.ADMIN},
        )
        if created:
            user.set_password(PASSWORD)
            user.save()
        return user

    def _create_appointments(self, masters, clients):
        tz = timezone.get_current_timezone()
        today = timezone.localdate()
        past_statuses = [
            Appointment.Status.COMPLETED,
            Appointment.Status.COMPLETED,
            Appointment.Status.COMPLETED,
            Appointment.Status.CANCELLED,
            Appointment.Status.NO_SHOW,
        ]

        for day_offset in range(-30, 8):
            day = today + timedelta(days=day_offset)
            if day.weekday() == 6:  # Sunday is a day off
                continue

            for master in masters:
                services = list(master.services.all())
                used = []
                for _ in range(random.randint(1, 4)):
                    hour = random.choice([10, 11, 12, 13, 15, 16, 17, 18])
                    minute = random.choice([0, 30])
                    start = timezone.make_aware(
                        datetime(day.year, day.month, day.day, hour, minute), tz
                    )
                    service = random.choice(services)
                    end = start + timedelta(minutes=service.duration_minutes)

                    if any(start < u_end and end > u_start for u_start, u_end in used):
                        continue
                    used.append((start, end))

                    if day_offset < 0:
                        status = random.choice(past_statuses)
                    else:
                        status = Appointment.Status.CONFIRMED

                    appointment = Appointment(
                        client=random.choice(clients),
                        master=master,
                        service=service,
                        start_datetime=start,
                        status=status,
                    )
                    if status == Appointment.Status.CANCELLED:
                        appointment.cancelled_at = start - timedelta(days=1)
                    appointment.save()

    # ---------- clear ----------

    def _clear(self):
        demo_users = User.objects.filter(email__iendswith=DEMO_DOMAIN)
        demo_profiles = MasterProfile.objects.filter(user__in=demo_users)

        # appointments first: they reference users and masters with PROTECT
        deleted_by_client, _ = Appointment.objects.filter(client__in=demo_users).delete()
        deleted_by_master, _ = Appointment.objects.filter(master__in=demo_profiles).delete()

        WorkingHours.objects.filter(master__in=demo_profiles).delete()
        demo_profiles.delete()
        deleted_users, _ = demo_users.delete()

        # demo services that nothing references any more
        names = [name for name, *_ in SERVICES]
        removed_services = 0
        for service in Service.objects.filter(name__in=names):
            if not service.appointments.exists():
                service.delete()
                removed_services += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Demo data removed: {deleted_users} users, "
                f"{deleted_by_client + deleted_by_master} appointments, "
                f"{removed_services} services."
            )
        )