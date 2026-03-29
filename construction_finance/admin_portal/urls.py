from django.urls import path
from . import views

urlpatterns = [
    # ✅ Admin login (main entry)
    path('', views.login_view, name='admin_login'),

    # ✅ Users dashboard
    path('users/', views.users_view, name='admin_portal_users'),

    # ✅ Logout
    path('logout/', views.logout_view, name='admin_logout'),
]
