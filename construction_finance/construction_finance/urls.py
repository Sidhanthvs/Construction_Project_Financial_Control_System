from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static

from reports.views importfrom django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static

from accounts import views as account_api_views
from projects import views as project_api_views
from admin_portal import views as admin_portal_views
from construction_finance import views as project_views


urlpatterns = [
    path('admin/', admin.site.urls),

    # ✅ ADMIN PORTAL (clean system)
    path('app/', include('admin_portal.urls')),

    # ❌ REMOVED register route
    # ❌ REMOVED duplicate admin routes

    # API routes
    path('reports/', include('reports.urls')),
    path('projects/', include('projects.urls')),
    path('finance/', include('finance.urls')),
    path('accounts/', include('accounts.urls')),

    path('api/auth/register/', account_api_views.api_register),
    path('api/auth/login/', account_api_views.api_login),
    path('api/auth/logout/', account_api_views.api_logout),
    path('api/auth/session/', account_api_views.api_session),
    path('api/auth/notifications/', account_api_views.api_notifications),
    path('api/auth/admin/user-projects/', account_api_views.api_admin_user_projects),

    path('api/projects/', project_api_views.api_projects),
    path('api/projects/<int:pk>/', project_api_views.api_project_detail),
    path('api/finance/', include('finance.api_urls')),
    path('api/estimator/', include('estimator.urls')),

    # ✅ USER FRONTEND (React)
    path('', project_views.spa_index, name='spa_root'),

    # ✅ SPA fallback (SAFE VERSION)
    re_path(r'^(?!admin|api|app|reports|projects|finance|accounts).*$', project_views.spa_index),
]

urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT) dashboard
from accounts import views as account_api_views
from projects import views as project_api_views
from admin_portal import views as admin_portal_views
from construction_finance import views as project_views   # ✅ ADD THIS


urlpatterns = [
    path('admin/', admin.site.urls),

    # Admin portal routes
    path('admin-portal/', include('admin_portal.urls')),

    # ✅ Admin login at /app/
    path('app/', admin_portal_views.login_view, name='admin_login'),

    # Other admin-related aliases
    path('backend-admin-login/', admin_portal_views.login_view),
    path('backend-admin-register/', admin_portal_views.register_view),
    path('backend-admin-users/', account_api_views.user_list),

    # API routes
    path('reports/', include('reports.urls')),
    path('projects/', include('projects.urls')),
    path('finance/', include('finance.urls')),
    path('accounts/', include('accounts.urls')),

    path('api/auth/register/', account_api_views.api_register),
    path('api/auth/login/', account_api_views.api_login),
    path('api/auth/logout/', account_api_views.api_logout),
    path('api/auth/session/', account_api_views.api_session),
    path('api/auth/notifications/', account_api_views.api_notifications),
    path('api/auth/admin/user-projects/', account_api_views.api_admin_user_projects),

    path('api/projects/', project_api_views.api_projects),
    path('api/projects/<int:pk>/', project_api_views.api_project_detail),
    path('api/finance/', include('finance.api_urls')),
    path('api/estimator/', include('estimator.urls')),

    # ✅ React app at ROOT (/)
    path('', project_views.spa_index, name='spa_root'),

    # ✅ Catch all frontend routes
    re_path(r'^(?!admin|api|reports|projects|finance|accounts).*$', project_views.spa_index),
]

urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
