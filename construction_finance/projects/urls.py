from django.urls import path
from . import api_views

urlpatterns = [
    # Projects CRUD
    path('', api_views.project_list_api, name='project_list_api'),
    path('<int:pk>/', api_views.project_detail_api, name='project_detail_api'),
    # Dashboard summary
    path('dashboard/', api_views.dashboard_api, name='dashboard_api'),
    # ML Smart Estimator
    path('predict/', api_views.predict_budget, name='predict_budget'),
    path('download-report/', api_views.download_report, name='download_report'),
]
