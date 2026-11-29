# Barbershop Booking

A full-stack web application for a barbershop: clients browse services and masters, pick a free time slot and book online. Masters manage their own schedule, and the owner manages the whole business from an admin panel with statistics.

> Portfolio project. Backend: Django REST Framework. Frontend: React + TypeScript.

## Screenshots

![Home page](docs/screenshots/home.png)

### Client

| Booking flow | My appointments |
|---|---|
| ![Booking flow](docs/screenshots/booking.png) | ![My appointments](docs/screenshots/my-appointments.png) |
| **Masters** | **Mobile** |
| ![Masters](docs/screenshots/masters.png) | <img src="docs/screenshots/mobile-home.png" alt="Mobile home" width="49%"> <img src="docs/screenshots/mobile-booking.png" alt="Mobile booking" width="49%"> |

### Master

| Daily schedule | Working hours |
|---|---|
| ![Master schedule](docs/screenshots/master-schedule.png) | ![Working hours](docs/screenshots/master-hours.png) |

### Admin

| Dashboard | Clients |
|---|---|
| ![Admin dashboard](docs/screenshots/dashboard.png) | ![Clients](docs/screenshots/clients.png) |
| **Services** | |
| ![Admin services](docs/screenshots/admin-services.png) | |

### Languages (EN / CS / UK / RU)

| Czech | Ukrainian | Russian |
|---|---|---|
| ![Booking in Czech](docs/screenshots/booking-cs.png) | ![Dashboard in Ukrainian](docs/screenshots/dashboard-uk.png) | ![Home in Russian](docs/screenshots/home-ru.png) |

## Features

### Client
- Registration, login and logout (session-based)
- Browse services with prices and durations
- Browse masters and the services each one provides
- Pick a service, a master, a date and a free time slot
- View own appointments and cancel them (up to 2 hours before the visit)

### Master
- View own appointments for any day, with client name and phone
- Manage the weekly working schedule (multiple intervals per day, e.g. a lunch break)

### Admin
- Dashboard: appointments by status, revenue, top services and top masters for any period
- Services: create, edit, disable
- Masters: create (user and profile in one request), assign services, disable
- Clients: search, block and unblock

### UI
- Dark theme with a brass accent, Playfair Display + Inter typography
- Responsive layout from 375 px phones to desktop, mobile menu
- Four interface languages: English, Czech, Ukrainian and Russian. The language is picked from the device settings on the first visit and can be switched in the header (the choice is remembered)
- Prices in Czech crowns (Kč), dates and numbers formatted for the selected language
- Loading skeletons, empty states and accessible focus styles

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Python, Django, Django REST Framework |
| Database | SQLite in development (PostgreSQL planned for deployment) |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router |
| Tests | Pytest, pytest-django |
| Version control | Git, GitHub, Conventional Commits |

## Key design decisions

**Free slot calculation.** `get_available_slots(master, service, date)` takes the master's working intervals for the weekday, walks them in a 30-minute grid and discards candidates that do not fit the service duration, overlap an existing non-cancelled appointment (`A.start < B.end AND A.end > B.start`) or lie in the past. Existing appointments are loaded with a single query, not one per slot.

**Double-booking protection.** `create_appointment` runs inside `transaction.atomic()` and locks the master's row with `select_for_update()`, so two simultaneous requests for the same master are processed one after another and the second one sees the first booking. Note: SQLite does not support row locks, so this protection takes effect on PostgreSQL (see Roadmap).

**Price and end time are stored on the appointment.** `price_at_booking` and `end_datetime` are saved at booking time, so later price or duration changes do not rewrite history or statistics.

**Soft delete.** Services and masters are disabled (`is_active=False`) rather than deleted. Appointments reference them with `on_delete=PROTECT`, so history is never lost.

**Roles and permissions.** One `User` model with a `role` field (`client`, `master`, `admin`) and email as the login. Access is enforced on the server with custom DRF permission classes; frontend route guards are only a UX convenience. Self-registration always creates a `client`, the role cannot be set from the request.

**Session authentication with CSRF protection.** Authentication uses an `HttpOnly` session cookie plus a CSRF token header instead of a token in `localStorage`, so a script injected into the page cannot steal the credentials. Logging out destroys the session on the server, and blocking a user takes effect immediately. Login is rate limited.

**Time zones.** Datetimes are stored in UTC (`USE_TZ=True`) and the shop works in `Europe/Kyiv`.

**Business logic outside views.** Booking, cancellation and statistics live in service modules (`bookings/services.py`, `scheduling/services.py`, `bookings/analytics.py`), and views stay thin. This makes the logic easy to test without HTTP.

**Statistics in the database.** The dashboard uses `aggregate` and `annotate` (`GROUP BY`) instead of loops in Python.

## Project structure

```
barbershop-booking/
├── backend/
│   ├── config/          # settings, root urls
│   ├── users/           # custom User, auth, permissions, admin clients API
│   ├── catalog/         # Service, MasterProfile, admin APIs, seed_demo command
│   ├── scheduling/      # WorkingHours, free slots calculation
│   ├── bookings/        # Appointment, booking and cancellation logic, dashboard
│   ├── conftest.py      # shared pytest fixtures
│   └── pytest.ini
└── frontend/
    └── src/
        ├── api/         # API client (cookies + CSRF) and endpoint functions
        ├── auth/        # AuthContext
        ├── components/  # Layout, RequireAuth, shared UI (cards, badges, icons)
        ├── i18n/        # translations (en, cs, uk, ru) and the language provider
        ├── pages/       # client, master and admin/ pages
        ├── types/       # TypeScript types of API responses
        └── utils/       # small formatting helpers
```

## Getting started

### Requirements
- Python 3.12+
- Node.js 20+

### Backend

```bash
cd backend
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser   # the superuser gets the admin role automatically
python manage.py seed_demo         # optional: demo services, masters, clients and appointments
python manage.py runserver
```

The API is available at `http://127.0.0.1:8000/api/`.

### Frontend

```bash
cd frontend
cp .env.example .env     # on Windows: copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server proxies `/api` and `/media` to Django, so the browser works with a single origin (no CORS issues, cookies just work).

To open the site from another device in the same network, run `npm run dev -- --host` and add that address to `CSRF_TRUSTED_ORIGINS` in the Django settings.

### Demo data

```bash
python manage.py seed_demo           # create demo data (idempotent)
python manage.py seed_demo --clear   # remove only demo data (@demo.com users)
```

Demo accounts (password `DemoPass123!`):

| Role | Email |
|---|---|
| Master | `ivan.master@demo.com` |
| Client | `anna@demo.com` |

Sign in with the superuser you created to access the admin panel. The demo command is for development only.

### Tests

```bash
cd backend
pytest -q
```

The suite covers slot calculation, booking and cancellation rules, double-booking rejection, role permissions, authentication, admin APIs and the seed command.

## API overview

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/services/` | public |
| GET | `/api/masters/` | public |
| GET | `/api/masters/<id>/slots/?service=<id>&date=YYYY-MM-DD` | public |
| POST | `/api/auth/register/`, `/api/auth/login/`, `/api/auth/logout/` | public / authenticated |
| GET | `/api/auth/me/` | authenticated |
| POST | `/api/appointments/` | client |
| GET | `/api/appointments/mine/` | client |
| POST | `/api/appointments/<id>/cancel/` | client |
| GET | `/api/master/schedule/?date=YYYY-MM-DD` | master |
| GET, POST, PATCH, DELETE | `/api/master/working-hours/` | master |
| GET | `/api/admin/dashboard/?date_from=&date_to=` | admin |
| CRUD | `/api/admin/services/`, `/api/admin/masters/` | admin |
| GET, PATCH | `/api/admin/clients/` | admin |

## Roadmap

- [ ] Docker and PostgreSQL, environment-based settings
- [ ] Concurrency test proving that parallel requests cannot double-book a slot (needs PostgreSQL)
- [ ] Email notifications (booking confirmation, reminders)
- [ ] Production deployment with HTTPS
- [ ] Frontend tests
- [x] Mobile navigation and UI polish
- [x] Interface languages: English, Czech, Ukrainian, Russian

## Author

Vladyslav Dub