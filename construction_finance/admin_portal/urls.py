from django.urls import path
from . import views

urlpatterns = [
    # ================= LOGIN =================
    path('', views.login_view, name='admin_portal_login'),

    # ================= USERS =================
    path('users/', views.users_view, name='admin_portal_users'),

    # ================= DASHBOARD =================
    path('dashboard/', views.dashboard_view, name='admin_dashboard'),

    # ================= LOGOUT =================
    path('logout/', views.logout_view, name='admin_portal_logout'),
]
