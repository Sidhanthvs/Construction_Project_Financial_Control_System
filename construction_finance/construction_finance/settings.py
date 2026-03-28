"""
Django settings for construction_finance project.
"""

import os
from pathlib import Path
from urllib.parse import unquote, urlparse

BASE_DIR = Path(__file__).resolve().parent.parent


def env_bool(name, default=False):
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def env_list(name, default=""):
    value = os.getenv(name, default)
    return [item.strip() for item in value.split(",") if item.strip()]


def parse_database_url(raw_url):
    parsed = urlparse(raw_url)
    scheme = parsed.scheme.lower()

    if scheme in {"postgres", "postgresql"}:
        return {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": unquote(parsed.path.lstrip("/")),
            "USER": unquote(parsed.username or ""),
            "PASSWORD": unquote(parsed.password or ""),
            "HOST": parsed.hostname or "",
            "PORT": str(parsed.port or ""),
        }

    if scheme == "sqlite":
        db_path = unquote(parsed.path or "")
        if db_path.startswith("/"):
            db_path = db_path[1:]
        if not db_path:
            db_path = "db.sqlite3"

        resolved_path = Path(db_path)
        if not resolved_path.is_absolute():
            resolved_path = BASE_DIR / resolved_path

        return {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": str(resolved_path),
        }

    raise ValueError(f"Unsupported database URL scheme: {parsed.scheme}")


def database_config(*, url_env, prefix, default_name, default_user="postgres", default_password="9356", default_host="localhost", default_port="5432"):
    database_url = os.getenv(url_env)
    if database_url:
        return parse_database_url(database_url)

    return {
        "ENGINE": os.getenv(f"{prefix}_ENGINE", "django.db.backends.postgresql"),
        "NAME": os.getenv(f"{prefix}_NAME", default_name),
        "USER": os.getenv(f"{prefix}_USER", default_user),
        "PASSWORD": os.getenv(f"{prefix}_PASSWORD", default_password),
        "HOST": os.getenv(f"{prefix}_HOST", default_host),
        "PORT": os.getenv(f"{prefix}_PORT", default_port),
    }


SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "unsafe-key")
DEBUG = True

ALLOWED_HOSTS = ["*"]

CSRF_TRUSTED_ORIGINS = env_list("DJANGO_CSRF_TRUSTED_ORIGINS")


INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "accounts",
    "projects",
    "finance",
    "reports",
    "estimator",
    "admin_portal",
]


MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


ROOT_URLCONF = "construction_finance.urls"


# ✅ TEMPLATES (KEEP BOTH)
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [
            BASE_DIR / "templates",
            BASE_DIR / "dist",
        ],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]


WSGI_APPLICATION = "construction_finance.wsgi.application"


# ================= DATABASE ================= #

default_database = database_config(
    url_env="DATABASE_URL",
    prefix="DB",
    default_name="construction_finance",
)

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": "construction_finance",
        "USER": "postgres",
        "PASSWORD": "9356",
        "HOST": "localhost",
        "PORT": "5432",
    },

    "admin_db": {   # ✅ THIS NAME MUST MATCH ROUTER
        "ENGINE": "django.db.backends.postgresql",
        "NAME": "construction_finance_admin",  # ✅ your actual DB
        "USER": "postgres",
        "PASSWORD": "9356",
        "HOST": "localhost",
        "PORT": "5432",
    },
}


# ================= STATIC (FINAL FIX) ================= #

STATIC_URL = "/static/"   # ✅ FIXED

STATICFILES_DIRS = [
    BASE_DIR / "dist",    # ✅ IMPORTANT
]

STATIC_ROOT = BASE_DIR / "staticfiles"


MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"


# ================= AUTH ================= #

AUTH_USER_MODEL = "accounts.User"

LOGIN_URL = "/app/"
LOGIN_REDIRECT_URL = "/"
LOGOUT_REDIRECT_URL = "/app/"


DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"