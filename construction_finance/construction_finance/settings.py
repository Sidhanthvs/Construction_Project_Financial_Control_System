"""
Django settings for construction_finance project.
"""

import os
from pathlib import Path
from urllib.parse import unquote, urlparse
import dj_database_url   # ✅ IMPORTANT

BASE_DIR = Path(__file__).resolve().parent.parent


def env_bool(name, default=False):
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def env_list(name, default=""):
    value = os.getenv(name, default)
    return [item.strip() for item in value.split(",") if item.strip()]


SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "unsafe-key")

DEBUG = False   # ✅ PRODUCTION

ALLOWED_HOSTS = [".onrender.com"]   # ✅ REQUIRED

CSRF_TRUSTED_ORIGINS = ["https://*.onrender.com"]


# ================= APPS ================= #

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


# ================= MIDDLEWARE ================= #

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


# ================= TEMPLATES ================= #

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


# ================= DATABASE (MULTI DB FOR RENDER) ================= #

DATABASES = {
    "default": dj_database_url.config(
        default=os.getenv("DATABASE_URL")
    ),

    "admin_db": dj_database_url.parse(
        os.getenv("ADMIN_DATABASE_URL")
    )
}

# ✅ KEEP ROUTER
DATABASE_ROUTERS = ["construction_finance.db_router.AdminPortalRouter"]


# ================= STATIC ================= #

STATIC_URL = "/static/"

STATICFILES_DIRS = [
    BASE_DIR / "dist",
]

STATIC_ROOT = BASE_DIR / "staticfiles"


# ================= MEDIA ================= #

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"


# ================= AUTH ================= #

AUTH_USER_MODEL = "accounts.User"

LOGIN_URL = "/app/"
LOGIN_REDIRECT_URL = "/"
LOGOUT_REDIRECT_URL = "/app/"


DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
