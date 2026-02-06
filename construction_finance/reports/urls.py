from django.urls import path
from . import views

urlpatterns = [
    path('', views.dashboard, name='dashboard'), # Reports main page (reused dashboard or report list)
    path('list/', views.reports_page, name='reports'),
    path('export/pdf/', views.export_projects_pdf, name='export_projects_pdf'),
    path('export/excel/', views.export_expenses_excel, name='export_expenses_excel'),
]
