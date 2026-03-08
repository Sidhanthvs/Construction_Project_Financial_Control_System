from django.urls import path
from . import views

urlpatterns = [
    path('expenses/', views.expense_list, name='expense_list'),
    path('expenses/new/', views.ExpenseCreateView.as_view(), name='expense_create'),
    path('contractors/', views.contractor_list, name='contractor_list'),
    path('contractors/new/', views.ContractorCreateView.as_view(), name='contractor_create'),
    path('contractors/<int:pk>/', views.ContractorDetailView.as_view(), name='contractor_detail'),
    path('contractors/<int:pk>/edit/', views.ContractorUpdateView.as_view(), name='contractor_update'),
    path('contractors/<int:pk>/delete/', views.ContractorDeleteView.as_view(), name='contractor_delete'),
    path('payments/', views.payment_list, name='payment_list'),
    path('payments/new/', views.PaymentCreateView.as_view(), name='payment_create'),
]
