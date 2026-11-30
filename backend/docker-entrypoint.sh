#!/bin/sh
# Runs before the web server on every container start.
set -e

python manage.py migrate --noinput

# In demo mode, demo data is recreated on each start: fresh appointment dates
# and anything visitors changed in demo accounts is undone. Real users stay.
case "$DEMO_MODE" in
  [Tt]rue|1|[Yy]es|[Oo]n)
    python manage.py seed_demo --reset
    ;;
esac

exec "$@"
