from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from reports.views import dashboard
from estimator.views import estimator_page
from accounts import views as account_api_views
from projects import views as project_api_views
from admin_portal import views as admin_portal_views

urlpatterns = [
    path('admin/', admin.site.urls),
    path('admin-portal/', include('admin_portal.urls')),
    path('backend-admin-login/', admin_portal_views.login_view, name='backend_admin_login_alias'),
    path('backend-admin-register/', admin_portal_views.register_view, name='backend_admin_register_alias'),
    path('backend-admin-users/', account_api_views.user_list, name='backend_admin_users_alias'),
    path('', dashboard, name='home'), # Home redirect to dashboard
    path('estimator/', estimator_page, name='estimator_page'),
    path('reports/', include('reports.urls')),
    path('projects/', include('projects.urls')),
    path('finance/', include('finance.urls')),
    path('accounts/', include('accounts.urls')),
    path('api/auth/register/', account_api_views.api_register, name='api_auth_register'),
    path('api/auth/login/', account_api_views.api_login, name='api_auth_login'),
    path('api/auth/logout/', account_api_views.api_logout, name='api_auth_logout'),
    path('api/auth/session/', account_api_views.api_session, name='api_auth_session'),
    path('api/auth/notifications/', account_api_views.api_notifications, name='api_auth_notifications'),
    path('api/auth/admin/user-projects/', account_api_views.api_admin_user_projects, name='api_auth_admin_user_projects'),
    path('api/projects/', project_api_views.api_projects, name='api_projects'),
    path('api/projects/<int:pk>/', project_api_views.api_project_detail, name='api_project_detail'),
    path('api/finance/', include('finance.api_urls')),
    path('api/estimator/', include('estimator.urls')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

