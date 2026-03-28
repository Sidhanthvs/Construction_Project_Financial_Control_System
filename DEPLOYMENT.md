# Deployment Guide

This project is now set up to deploy as one containerized Django service that also serves the built React frontend at `/app/`.

## What gets deployed

- Django API, admin pages, and server-side views
- React frontend served by Django at `/app/`
- PostgreSQL for application data
- Optional admin portal account bootstrap on startup

## Required environment variables

- `DJANGO_SECRET_KEY`: long random secret
- `DJANGO_DEBUG=false`
- `DJANGO_ALLOWED_HOSTS`: comma-separated hostnames, for example `your-app.onrender.com,www.example.com`
- `DATABASE_URL`: PostgreSQL connection string

## Optional environment variables

- `ADMIN_DATABASE_URL`: second PostgreSQL connection string for `admin_db`
  If omitted, the app reuses `DATABASE_URL`, which is the simplest deployment option.
- `DJANGO_CSRF_TRUSTED_ORIGINS`: comma-separated origins, for example `https://your-app.onrender.com,https://www.example.com`
- `DJANGO_SECURE_SSL_REDIRECT=true`
- `DJANGO_SESSION_COOKIE_SECURE=true`
- `DJANGO_CSRF_COOKIE_SECURE=true`
- `DJANGO_SUPERUSER_USERNAME`
- `DJANGO_SUPERUSER_PASSWORD`
- `DJANGO_SUPERUSER_EMAIL`
- `ADMIN_PORTAL_USERNAME`
- `ADMIN_PORTAL_PASSWORD`
- `ADMIN_PORTAL_DISPLAY_NAME`
- `GUNICORN_WORKERS`
- `GUNICORN_TIMEOUT`

## Local production-style run with Docker

1. Build the image:

```bash
docker build -t construction-finance-app .
```

2. Run it against Postgres:

```bash
docker run --rm -p 8000:8000 \
  -e DJANGO_SECRET_KEY=change-me \
  -e DJANGO_DEBUG=false \
  -e DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1 \
  -e DATABASE_URL=postgresql://postgres:postgres@host.docker.internal:5432/construction_finance \
  -e DJANGO_SUPERUSER_USERNAME=admin \
  -e DJANGO_SUPERUSER_PASSWORD=admin12345 \
  -e DJANGO_SUPERUSER_EMAIL=admin@example.com \
  construction-finance-app
```

3. Open:

- `http://localhost:8000/app/` for the React app
- `http://localhost:8000/admin-portal/` for the backend admin portal
- `http://localhost:8000/admin/` for Django admin

## Cloud deployment notes

- Any platform that can deploy a Dockerfile works well here.
- Point `DATABASE_URL` to your managed PostgreSQL instance.
- If you want the admin portal tables in the same database, leave `ADMIN_DATABASE_URL` unset.
- Make sure your public domain is included in both `DJANGO_ALLOWED_HOSTS` and `DJANGO_CSRF_TRUSTED_ORIGINS`.

## Startup behavior

On container start, the app automatically:

- runs `migrate`
- runs `migrate --database=admin_db`
- optionally creates or updates the Django superuser
- optionally creates or updates the admin portal account
- starts Gunicorn
