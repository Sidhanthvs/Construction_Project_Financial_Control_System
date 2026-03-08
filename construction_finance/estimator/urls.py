from django.urls import path

from . import views

urlpatterns = [
    path("predict/", views.predict_cost, name="predict_cost"),
    path("health/", views.health_check, name="estimator_health"),
]
