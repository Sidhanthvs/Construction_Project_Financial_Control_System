from django.urls import path

from . import views

urlpatterns = [
    path('register/', views.register_view, name='admin_portal_register'),
    path('logout/', views.logout_view, name='admin_portal_logout'),
    path('dashboard/', views.dashboard_view, name='admin_portal_dashboard'),
    path('users/', views.users_view, name='admin_portal_users'),
    path('', views.dashboard_view, name='admin_portal_home'),
]
