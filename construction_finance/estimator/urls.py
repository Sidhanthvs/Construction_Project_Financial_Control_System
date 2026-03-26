from django.urls import path

from . import views

urlpatterns = [
    path('', views.index, name='index'),
    path('predict/', views.predict_cost, name='predict_cost'),
]
