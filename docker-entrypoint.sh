#!/bin/sh
set -e

python construction_finance/manage.py migrate --noinput
python construction_finance/manage.py migrate --database=admin_db --noinput

if [ -n "${DJANGO_SUPERUSER_USERNAME:-}" ] && [ -n "${DJANGO_SUPERUSER_PASSWORD:-}" ]; then
  python construction_finance/manage.py shell -c "import os; from django.contrib.auth import get_user_model; User = get_user_model(); username = os.environ['DJANGO_SUPERUSER_USERNAME']; password = os.environ['DJANGO_SUPERUSER_PASSWORD']; email = os.environ.get('DJANGO_SUPERUSER_EMAIL', ''); user = User.objects.filter(username=username).first(); user = user or User.objects.create_superuser(username=username, email=email, password=password); user.email = email; user.is_staff = True; user.is_superuser = True; user.role = 'admin'; user.set_password(password); user.save()"
fi

if [ -n "${ADMIN_PORTAL_USERNAME:-}" ] && [ -n "${ADMIN_PORTAL_PASSWORD:-}" ]; then
  python construction_finance/manage.py create_admin_portal_account \
    --username "${ADMIN_PORTAL_USERNAME}" \
    --password "${ADMIN_PORTAL_PASSWORD}" \
    --display-name "${ADMIN_PORTAL_DISPLAY_NAME:-}"
fi

exec gunicorn construction_finance.wsgi:application \
  --chdir /app/construction_finance \
  --bind "0.0.0.0:${PORT:-8000}" \
  --workers "${GUNICORN_WORKERS:-3}" \
  --timeout "${GUNICORN_TIMEOUT:-120}"

