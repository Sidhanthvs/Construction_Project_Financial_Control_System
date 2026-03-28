from django.urls import path

from construction_finance import views as project_views

from . import views


urlpatterns = [
    path("login/", project_views.frontend_login_redirect, name="login"),
    path("logout/", views.logout_page, name="logout"),
    path("register/", project_views.frontend_register_redirect, name="register"),
    path("users/", views.user_list, name="user_list"),
    path("api/register/", views.api_register, name="api_register"),
    path("api/login/", views.api_login, name="api_login"),
    path("api/logout/", views.api_logout, name="api_logout"),
    path("api/session/", views.api_session, name="api_session"),
    path("api/notifications/", views.api_notifications, name="api_notifications"),
    path("api/admin/user-projects/", views.api_admin_user_projects, name="api_admin_user_projects"),
]
