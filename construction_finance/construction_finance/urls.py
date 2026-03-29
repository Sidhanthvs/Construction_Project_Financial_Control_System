from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path

from accounts import views as account_api_views
from construction_finance import views as project_views
from projects import views as project_api_views


urlpatterns = [
    # ================= DJANGO ADMIN =================
    path("admin/", admin.site.urls),

    # ================= ADMIN PORTAL =================
    path("app/", include("admin_portal.urls")),

    # ================= BACKEND ROUTES =================
    path("reports/", include("reports.urls")),
    path("projects/", include("projects.urls")),
    path("finance/", include("finance.urls")),
    path("accounts/", include("accounts.urls")),

    # ================= APIs =================
    path("api/auth/login/", account_api_views.api_login),
    path("api/auth/logout/", account_api_views.api_logout),
    path("api/auth/session/", account_api_views.api_session),
    path("api/auth/notifications/", account_api_views.api_notifications),
    path("api/auth/admin/user-projects/", account_api_views.api_admin_user_projects),

    path("api/projects/", project_api_views.api_projects),
    path("api/projects/<int:pk>/", project_api_views.api_project_detail),
    path("api/finance/", include("finance.api_urls")),
    path("api/estimator/", include("estimator.urls")),
]


# ================= REACT FRONTEND =================

urlpatterns += [
    # Root React app
    path("", project_views.spa_index, name="spa_root"),

    # ✅ SAFER SPA fallback (STRICT)
    re_path(
        r"^(?!admin(?:/|$)|app(?:/|$)|api(?:/|$)|reports(?:/|$)|projects(?:/|$)|finance(?:/|$)|accounts(?:/|$)|static(?:/|$)|media(?:/|$)).*",
        project_views.spa_index,
        name="spa_fallback",
    ),
]


# ================= MEDIA =================
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
