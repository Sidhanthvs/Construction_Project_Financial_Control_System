from django.urls import path

from . import views


urlpatterns = [
    path('summary/', views.api_summary, name='api_finance_summary'),
    path('contractors/', views.api_contractors, name='api_finance_contractors'),
    path('contractors/<int:pk>/', views.api_contractor_detail, name='api_finance_contractor_detail'),
    path('expenses/', views.api_expenses, name='api_finance_expenses'),
    path('expenses/<int:pk>/', views.api_expense_detail, name='api_finance_expense_detail'),
    path('payments/', views.api_payments, name='api_finance_payments'),
    path('payments/<int:pk>/', views.api_payment_detail, name='api_finance_payment_detail'),
]
