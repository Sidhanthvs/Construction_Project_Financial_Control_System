from django.urls import path

from . import views

urlpatterns = [
    path('login/', views.login_view, name='admin_portal_login'),
    path('register/', views.register_view, name='admin_portal_register'),
    path('logout/', views.logout_view, name='admin_portal_logout'),
    path('users/', views.users_view, name='admin_portal_users'),
    path('', views.users_view, name='admin_portal_home'),
]
