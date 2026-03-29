"""
Django settings for construction_finance project.
"""

import os
from pathlib import Path
import dj_database_url

BASE_DIR = Path(__file__).resolve().parent.parent


# ================= BASIC ================= #

SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "unsafe-key")

DEBUG = False  # ✅ PRODUCTION

ALLOWED_HOSTS = [".onrender.com"]  # ✅ REQUIRED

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

    # ✅ WhiteNoise for static files
    "whitenoise.middleware.WhiteNoiseMiddleware",

    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",

    # ✅ CSRF (KEEP THIS)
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

            # ✅ IMPORTANT: React build folder
            BASE_DIR.parent / "dist",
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

DATABASES = {
    "default": dj_database_url.config(
        default=os.getenv("DATABASE_URL")
    ),
}


# ================= STATIC ================= #

STATIC_URL = "/static/"

# ✅ Only assets folder (NOT entire dist)
STATICFILES_DIRS = [
    BASE_DIR.parent / "dist" / "assets",
]

STATIC_ROOT = BASE_DIR / "staticfiles"

# ✅ REQUIRED for production (fixes missing static issues)
STATICFILES_STORAGE = "whitenoise.storage.CompressedManifestStaticFilesStorage"


# ================= MEDIA ================= #

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"


# ================= AUTH ================= #

AUTH_USER_MODEL = "accounts.User"

LOGIN_URL = "/app/"
LOGIN_REDIRECT_URL = "/"
LOGOUT_REDIRECT_URL = "/app/"


# ================= SESSIONS ================= #

SESSION_ENGINE = "django.contrib.sessions.backends.db"


DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
