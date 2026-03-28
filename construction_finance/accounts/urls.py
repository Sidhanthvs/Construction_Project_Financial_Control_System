from django.urls import path
from django.views.generic import RedirectView

from . import views


urlpatterns = [
    # ✅ FIXED (no circular import)
    path("login/", RedirectView.as_view(url="/app/"), name="login"),
    path("register/", RedirectView.as_view(url="/app/register/"), name="register"),

    path("logout/", views.logout_page, name="logout"),
    path("users/", views.user_list, name="user_list"),

    # API routes
    path("api/register/", views.api_register, name="api_register"),
    path("api/login/", views.api_login, name="api_login"),
    path("api/logout/", views.api_logout, name="api_logout"),
    path("api/session/", views.api_session, name="api_session"),
    path("api/notifications/", views.api_notifications, name="api_notifications"),
    path("api/admin/user-projects/", views.api_admin_user_projects, name="api_admin_user_projects"),
]
