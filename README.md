# Barbershop Booking

A full-stack web application for a barbershop: clients browse services and masters, pick a free time slot and book online. Masters manage their own schedule, and the owner manages the whole business from an admin panel with statistics.

> Portfolio project. Backend: Django REST Framework and PostgreSQL. Frontend: React and TypeScript. Runs in Docker.

![Demo: booking, master schedule, owner dashboard, languages, mobile](docs/demo.gif)

## The problem it solves

A small barbershop usually takes bookings by phone and messengers and keeps them in a notebook or a shared spreadsheet. Clients can't see when a master is free, the same time gets promised twice, and the owner has no clear picture of revenue or which services sell. Barbershop Booking lets clients book a real free slot online, gives every master their own schedule, and shows the owner the numbers.

## Live demo

**https://barbershop-booking-bor0.onrender.com**

On the login page, pick **Client**, **Barber** or **Owner** to sign in to a demo account in one click.

- The demo runs on a free plan and sleeps when idle, so the first visit can take 30–60 seconds.
- Demo data is restored on every start, so feel free to book, cancel or change anything.
- Switch the interface language in the header: English, Czech, Ukrainian or Russian.

## Features

**Client**
- Registration, login and logout (session-based).
- Browse services with prices and durations, and masters with the services each one provides.
- Pick a service, a master, a date and a free time slot.
- View own appointments and cancel them (up to 2 hours before the visit).

**Master**
- View own appointments for any day, with the client's name and phone.
- Manage the weekly working schedule, with several intervals per day (for example, a lunch break).

**Owner (admin)**
- Dashboard: appointments by status, revenue, top services and top masters for any period.
- Services: create, edit, disable.
- Masters: create (user and profile in one request), assign services, disable.
- Clients: search, block and unblock.

**Interface**
- Four languages: English, Czech, Ukrainian and Russian. The language is picked from the device settings on the first visit and can be switched in the header (the choice is remembered).
- Prices in Czech crowns (Kč), dates and numbers formatted for the selected language.
- Responsive layout from 375 px phones to desktop, with a mobile menu.
- Dark theme with a brass accent, Playfair Display and Inter typography.
- Loading skeletons, empty states and accessible focus styles.

## Screenshots

| Booking flow | My appointments |
|---|---|
| ![Booking flow](docs/screenshots/booking.png) | ![My appointments](docs/screenshots/my-appointments.png) |
| **Master: daily schedule** | **Master: working hours** |
| ![Master schedule](docs/screenshots/master-schedule.png) | ![Working hours](docs/screenshots/master-hours.png) |
| **Owner dashboard** | **Clients** |
| ![Admin dashboard](docs/screenshots/dashboard.png) | ![Clients](docs/screenshots/clients.png) |
| **Services** | **Masters** |
| ![Admin services](docs/screenshots/admin-services.png) | ![Masters](docs/screenshots/masters.png) |
| **Home page** | **Mobile** |
| ![Home page](docs/screenshots/home.png) | <img src="docs/screenshots/mobile-home.png" alt="Mobile home" width="49%"> <img src="docs/screenshots/mobile-booking.png" alt="Mobile booking" width="49%"> |

**Languages**

| Czech | Ukrainian | Russian |
|---|---|---|
| ![Booking in Czech](docs/screenshots/booking-cs.png) | ![Dashboard in Ukrainian](docs/screenshots/dashboard-uk.png) | ![Home in Russian](docs/screenshots/home-ru.png) |

## Tech stack

| Part | Tools |
|---|---|
| Backend | Python, Django 6, Django REST Framework |
| Database | PostgreSQL (SQLite for quick local runs) |
| Frontend | React 19, TypeScript, React Router, Tailwind CSS 4, Vite |
| Tests | pytest, pytest-django (65 tests) |
| Deploy | Docker (multi-stage build), Gunicorn, WhiteNoise; Render and Neon for the demo |

## Architecture

```mermaid
flowchart LR
    user[Client / master / owner in the browser] -- session cookie + CSRF --> api
    subgraph web [Django web container]
        spa[React app, served by WhiteNoise]
        api[DRF API + role permissions] --> slots[Free slot calculation]
        api --> booking[Booking and cancellation]
        api --> stats[Dashboard statistics]
    end
    slots --> db[(PostgreSQL)]
    booking -- transaction + row lock --> db
    stats -- aggregate / annotate --> db
```

The main decisions:

- **Free slots.** `get_available_slots(master, service, date)` takes the master's working intervals for the weekday, walks them in a 30-minute grid and drops candidates that don't fit the service duration, overlap a non-cancelled appointment (`A.start < B.end AND A.end > B.start`) or lie in the past. Existing appointments are loaded with one query, not one per slot.
- **Double-booking protection.** `create_appointment` runs inside `transaction.atomic()` and locks the master's row with `select_for_update()`, so two simultaneous requests for the same master are processed one after another and the second one sees the first booking. The row lock works on PostgreSQL, which Docker and the live demo use (SQLite has no row locks).
- **History stays correct.** `price_at_booking` and `end_datetime` are saved on the appointment, so later price or duration changes don't rewrite history or statistics. Services and masters are disabled (`is_active=False`) rather than deleted, and appointments reference them with `on_delete=PROTECT`.
- **Roles on the server.** One `User` model with a `role` field (`client`, `master`, `admin`) and email as the login. Access is enforced by custom DRF permission classes; frontend route guards are only a convenience. Self-registration always creates a client.
- **Session authentication with CSRF.** An `HttpOnly` session cookie plus a CSRF token header instead of a token in `localStorage`, so an injected script can't steal the credentials. Logout destroys the session on the server, blocking a user takes effect at once, and login is rate limited.
- **Business logic outside views.** Booking, cancellation and statistics live in service modules (`bookings/services.py`, `scheduling/services.py`, `bookings/analytics.py`); views stay thin and the logic is tested without HTTP. The dashboard uses `aggregate` and `annotate` (`GROUP BY`) instead of loops in Python.
- **One container, one origin.** The Docker image builds the React app with Node, then Django serves both the API and the built frontend. Browser and API share one origin, so there are no CORS rules to maintain and session cookies just work. Every non-API URL returns the React app, so deep links like `/admin/dashboard` open directly.
- **Time zones.** Datetimes are stored in UTC (`USE_TZ=True`) and the shop works in `Europe/Kyiv`.

## Data model

```mermaid
erDiagram
    USER ||--o| MASTER_PROFILE : "is a master"
    MASTER_PROFILE }o--o{ SERVICE : provides
    MASTER_PROFILE ||--o{ WORKING_HOURS : "works"
    USER ||--o{ APPOINTMENT : "books (client)"
    MASTER_PROFILE ||--o{ APPOINTMENT : serves
    SERVICE ||--o{ APPOINTMENT : "booked as"

    USER {
        string email "unique, login"
        string phone
        string role "client | master | admin"
        bool is_active
    }
    MASTER_PROFILE {
        text bio
        image photo
        bool is_active
    }
    SERVICE {
        string name "unique"
        decimal price
        int duration_minutes
        bool is_active
    }
    WORKING_HOURS {
        int weekday
        time start_time
        time end_time
    }
    APPOINTMENT {
        datetime start_datetime
        datetime end_datetime
        string status "confirmed | completed | cancelled | no_show"
        decimal price_at_booking
        text notes
        datetime cancelled_at
    }
```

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

## Run locally

### With Docker (PostgreSQL, the same as production)

```bash
docker compose up --build
```

Open http://localhost:8000 and pick a demo role on the login page. Demo data is recreated on every start. Stop with `docker compose down` (add `-v` to also delete the database volume).

### Without Docker (SQLite)

Requirements: Python 3.12+, Node.js 20+.

```bash
cd backend
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt   # Windows; use .venv/bin/pip on macOS/Linux
python manage.py migrate
python manage.py createsuperuser                # the superuser gets the admin role automatically
python manage.py seed_demo                      # optional: demo services, masters, clients and appointments
python manage.py runserver                      # API on :8000, Django admin on /django-admin/

cd ../frontend
cp .env.example .env                            # on Windows: copy .env.example .env
npm install
npm run dev                                     # app on http://localhost:5173 (/api and /media are proxied)
```

To open the site from another device in the same network, run `npm run dev -- --host` and add that address to `CSRF_TRUSTED_ORIGINS`.

Demo data commands:

```bash
python manage.py seed_demo           # create demo data (idempotent)
python manage.py seed_demo --reset   # recreate demo data with fresh dates
python manage.py seed_demo --clear   # remove only demo data (@demo.com users)
```

### Environment variables

All variables are listed in [`backend/.env.example`](backend/.env.example).

| Variable | Purpose |
|---|---|
| `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS` | Standard Django settings; `SECRET_KEY` is required when `DEBUG=False`, the Render hostname is added automatically |
| `DATABASE_URL` | PostgreSQL connection; a local SQLite file when empty |
| `CSRF_TRUSTED_ORIGINS` | Origins allowed to send forms |
| `CORS_ALLOWED_ORIGINS` | Only needed when the frontend runs on another origin |
| `SECURE_SSL_REDIRECT` | `True` in production; set `False` to run production settings over plain HTTP locally |
| `DEMO_MODE` | One-click demo logins and demo data reset on start |

### Deploy (Render + Neon)

1. Create a free PostgreSQL database on [Neon](https://neon.tech) and copy its direct connection string (with `sslmode=require`).
2. On [Render](https://render.com) choose **New → Blueprint** and select this repository; `render.yaml` describes the web service.
3. Paste the Neon string as `DATABASE_URL`. `SECRET_KEY` is generated by Render, the rest comes from `render.yaml`.
4. Every push to `main` redeploys the service.

## Tests

```bash
cd backend
pytest -q                                # SQLite
docker compose exec web pytest -q        # PostgreSQL
```

65 tests cover the important business logic:
- **Free slots**: a working day, a day off, a booked slot, a cancelled appointment that frees the slot, a long service that needs enough room, overlapping working hours.
- **Booking**: success, the same slot twice, an overlapping booking, outside working hours, an inactive service or master, a master who doesn't provide the service, the price frozen after a price change.
- **Cancellation**: success, too late (less than 2 hours before), someone else's appointment, cancelling twice.
- **Auth**: registration without exposing the password, a role can't be set on registration, weak passwords, duplicate emails, wrong credentials, blocked clients, logout ending the session.
- **API permissions**: client, master and admin endpoints, own appointments only, dashboard revenue counting only completed visits, soft delete of services, admin can block a client but not edit or delete them.
- **Demo mode**: demo login off by default, login as each role, `seed_demo` creating data, `--reset` restoring changed demo data and keeping real users.

## Demo accounts

Only with `DEMO_MODE=True`, and only test data (password `DemoPass123!`):

| Role | Email |
|---|---|
| Owner (admin panel) | `owner@demo.com` |
| Master | `ivan.master@demo.com` |
| Client | `anna@demo.com` |

The login page also has one-click buttons for every role.

## Known limitations and next steps

- No email notifications yet: booking confirmations and reminders are the next step.
- No automated test yet that sends parallel requests to prove on PostgreSQL that a slot can't be double-booked.
- No frontend tests; the backend logic is covered.
- The shop works in one time zone (`Europe/Kyiv`) and one currency (Kč).

## Author

Vladyslav Dub

© 2026 Vladyslav Dub. All rights reserved. The code is published for portfolio review; please contact the author before reusing it.
