from django.urls import path

from . import views

urlpatterns = [
    path("", views.web_index, name="estimator_web_index"),
    path("predict/", views.web_predict_cost, name="estimator_web_predict"),
]
