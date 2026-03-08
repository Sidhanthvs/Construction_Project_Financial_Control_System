from django.urls import path
from . import views

urlpatterns = [
    path('api/', views.api_projects, name='api_projects'),
    path('api/<int:pk>/', views.api_project_detail, name='api_project_detail'),
    path('', views.project_list, name='project_list'),
    path('new/', views.project_create, name='project_create'),
    path('<int:pk>/', views.project_detail, name='project_detail'),
    path('<int:pk>/edit/', views.project_update, name='project_update'),
    path('<int:pk>/delete/', views.ProjectDeleteView.as_view(), name='project_delete'),
]
