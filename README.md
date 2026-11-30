# Barbershop Booking

A full-stack web application for a barbershop: clients browse services and masters, pick a free time slot and book online. Masters manage their own schedule, and the owner manages the whole business from an admin panel with statistics.

> Portfolio project. Backend: Django REST Framework + PostgreSQL. Frontend: React + TypeScript. Runs in Docker.

## Live demo

**https://barbershop-booking-bor0.onrender.com**

On the login page, pick **Client**, **Barber** or **Owner** to sign in to a demo account in one click.

- The demo runs on a free plan and sleeps when idle, so the first visit can take 30–60 seconds.
- Demo data is restored on every start, so feel free to book, cancel or change anything.

![Demo: booking, master schedule, owner dashboard, languages, mobile](docs/demo.gif)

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
| Database | PostgreSQL in Docker and production, SQLite fallback for quick local runs |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router |
| Infrastructure | Docker (multi-stage build), Docker Compose, Gunicorn, WhiteNoise, Render, Neon |
| Tests | Pytest, pytest-django |
| Version control | Git, GitHub, Conventional Commits |

## Key design decisions

**Free slot calculation.** `get_available_slots(master, service, date)` takes the master's working intervals for the weekday, walks them in a 30-minute grid and discards candidates that do not fit the service duration, overlap an existing non-cancelled appointment (`A.start < B.end AND A.end > B.start`) or lie in the past. Existing appointments are loaded with a single query, not one per slot.

**Double-booking protection.** `create_appointment` runs inside `transaction.atomic()` and locks the master's row with `select_for_update()`, so two simultaneous requests for the same master are processed one after another and the second one sees the first booking. The row lock works on PostgreSQL, which the Docker setup and the live demo use (SQLite has no row locks).

**Price and end time are stored on the appointment.** `price_at_booking` and `end_datetime` are saved at booking time, so later price or duration changes do not rewrite history or statistics.

**Soft delete.** Services and masters are disabled (`is_active=False`) rather than deleted. Appointments reference them with `on_delete=PROTECT`, so history is never lost.

**Roles and permissions.** One `User` model with a `role` field (`client`, `master`, `admin`) and email as the login. Access is enforced on the server with custom DRF permission classes; frontend route guards are only a UX convenience. Self-registration always creates a `client`, the role cannot be set from the request.

**Session authentication with CSRF protection.** Authentication uses an `HttpOnly` session cookie plus a CSRF token header instead of a token in `localStorage`, so a script injected into the page cannot steal the credentials. Logging out destroys the session on the server, and blocking a user takes effect immediately. Login is rate limited.

**Time zones.** Datetimes are stored in UTC (`USE_TZ=True`) and the shop works in `Europe/Kyiv`.

**Business logic outside views.** Booking, cancellation and statistics live in service modules (`bookings/services.py`, `scheduling/services.py`, `bookings/analytics.py`), and views stay thin. This makes the logic easy to test without HTTP.

**Statistics in the database.** The dashboard uses `aggregate` and `annotate` (`GROUP BY`) instead of loops in Python.

**One container, one origin.** The Docker image builds the React app with Node, then Django serves both the API and the built frontend (WhiteNoise, long-lived caching for hashed assets). Browser and API share one origin, so there are no CORS rules to maintain and session cookies just work. Every non-API URL returns the React app, so deep links like `/admin/dashboard` open directly.

**Twelve-factor settings.** Everything that differs between environments comes from environment variables: database URL, secret key, debug mode, allowed hosts, trusted origins. Production refuses to start without its own `SECRET_KEY` and turns on the HTTPS redirect and secure cookies.

**Demo mode.** With `DEMO_MODE=True` the login page offers one-click demo accounts (no passwords in the frontend code), and the demo data is recreated on every container start. Real users are never touched by the reset.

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
│   ├── docker-entrypoint.sh  # migrations (+ demo data reset) before the server starts
│   ├── .env.example     # environment variables
│   └── pytest.ini
├── Dockerfile           # frontend build + backend runtime in one image
├── docker-compose.yml   # app + PostgreSQL for local runs
├── render.yaml          # Render deployment blueprint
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

### Option 1: Docker (recommended)

Requires Docker Desktop. Starts PostgreSQL and the app with demo data:

```bash
docker compose up --build
```

Open `http://localhost:8000` and use the demo buttons on the login page. Run the tests against PostgreSQL inside the container:

```bash
docker compose exec web pytest -q
```

Stop with `docker compose down` (add `-v` to also delete the database volume).

### Option 2: Local development

Requirements: Python 3.12+, Node.js 20+.

#### Backend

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

The API is available at `http://127.0.0.1:8000/api/`, Django's own admin at `/django-admin/`. Without environment variables the backend runs in debug mode with a local SQLite file; set `DATABASE_URL` to use PostgreSQL.

#### Frontend

```bash
cd frontend
cp .env.example .env     # on Windows: copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server proxies `/api` and `/media` to Django, so the browser works with a single origin (no CORS issues, cookies just work).

To open the site from another device in the same network, run `npm run dev -- --host` and add that address to `CSRF_TRUSTED_ORIGINS` in the Django settings.

### Environment variables

All variables are listed in [`backend/.env.example`](backend/.env.example).

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | local SQLite file | PostgreSQL connection, e.g. `postgres://user:pass@host:5432/db` |
| `SECRET_KEY` | dev key (debug only) | Required when `DEBUG=False` |
| `DEBUG` | `True` | Set `False` in production |
| `ALLOWED_HOSTS` | `localhost,127.0.0.1` | Comma-separated; the Render hostname is added automatically |
| `CSRF_TRUSTED_ORIGINS` | local dev origins | Comma-separated origins allowed to send forms |
| `CORS_ALLOWED_ORIGINS` | Vite dev server | Only needed when the frontend runs on another origin |
| `SECURE_SSL_REDIRECT` | `True` (production) | Set `False` to run production settings over plain HTTP locally |
| `DEMO_MODE` | `False` | One-click demo logins and demo data reset on start |

### Demo data

```bash
python manage.py seed_demo           # create demo data (idempotent)
python manage.py seed_demo --reset   # recreate demo data with fresh dates
python manage.py seed_demo --clear   # remove only demo data (@demo.com users)
```

Demo accounts (test data only, password `DemoPass123!`):

| Role | Email |
|---|---|
| Owner (admin panel) | `owner@demo.com` |
| Master | `ivan.master@demo.com` |
| Client | `anna@demo.com` |

The demo command is for development and the public demo only.

### Deployment (Render + Neon)

1. Create a free PostgreSQL database on [Neon](https://neon.tech) and copy its direct connection string (with `sslmode=require`).
2. On [Render](https://render.com) choose **New → Blueprint** and select this repository; `render.yaml` describes the web service.
3. Paste the Neon string as `DATABASE_URL`. `SECRET_KEY` is generated by Render, the rest comes from `render.yaml`.
4. Every push to `main` redeploys the service.

### Tests

```bash
cd backend
pytest -q
```

The suite (65 tests) covers slot calculation, booking and cancellation rules, double-booking rejection, role permissions, authentication, demo login, admin APIs and the seed command. It runs on SQLite locally and on PostgreSQL in Docker.

## API overview

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/services/` | public |
| GET | `/api/masters/` | public |
| GET | `/api/masters/<id>/slots/?service=<id>&date=YYYY-MM-DD` | public |
| POST | `/api/auth/register/`, `/api/auth/login/`, `/api/auth/logout/` | public / authenticated |
| GET, POST | `/api/auth/demo-login/` | public, only with `DEMO_MODE` |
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

- [x] Docker and PostgreSQL, environment-based settings
- [x] Production deployment with HTTPS (live demo on Render + Neon)
- [ ] Concurrency test proving that parallel requests cannot double-book a slot on PostgreSQL
- [ ] Email notifications (booking confirmation, reminders)
- [ ] Frontend tests
- [x] Mobile navigation and UI polish
- [x] Interface languages: English, Czech, Ukrainian, Russian

## Author

Vladyslav Dub

© 2026 Vladyslav Dub. All rights reserved. The code is published for portfolio review; please contact the author before reusing it.