from django.urls import path
from . import api_views

urlpatterns = [
    # Contractors
    path('contractors/', api_views.contractor_list, name='contractor_list'),
    path('contractors/<int:pk>/', api_views.contractor_detail, name='contractor_detail'),
    # Expenses
    path('expenses/', api_views.expense_list, name='expense_list'),
    path('expenses/<int:pk>/', api_views.expense_detail, name='expense_detail'),
    # Payments
    path('payments/', api_views.payment_list, name='payment_list'),
    path('payments/<int:pk>/', api_views.payment_detail, name='payment_detail'),
]
