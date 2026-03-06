from django.urls import path
from . import views

urlpatterns = [
    path('predict/', views.predict_budget, name='predict_budget'),
]
