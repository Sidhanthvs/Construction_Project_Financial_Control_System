from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse


def api_root(request):
    return JsonResponse({'message': 'Construction Finance API', 'version': '2.0'})


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', api_root, name='api_root'),
    # Projects + dashboard + ML estimator
    path('api/projects/', include('projects.urls')),
    # Finance: expenses, payments, contractors
    path('api/', include('finance.urls')),
    # ML model (legacy predict endpoint kept for compatibility)
    path('api/ml/', include('ml_model.urls')),
    # Media files
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
