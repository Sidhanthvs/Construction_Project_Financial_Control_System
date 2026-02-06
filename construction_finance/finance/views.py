from django.shortcuts import render
from .models import Expense, Contractor, Payment

from django.views.generic.edit import CreateView, UpdateView
from django.views.generic.detail import DetailView
from django.urls import reverse_lazy
from django.db.models import Sum
from projects.models import Project

def expense_list(request):
    expenses = Expense.objects.all().order_by('-date')
    return render(request, 'finance/expense_list.html', {'expenses': expenses})

class ExpenseCreateView(CreateView):
    model = Expense
    fields = ['project', 'category', 'amount', 'date', 'description', 'receipt']
    template_name = 'finance/expense_form.html'
    success_url = reverse_lazy('expense_list')

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['projects'] = Project.objects.all()
        return context

def contractor_list(request):
    contractors = Contractor.objects.all()
    # Calculate totals for each contractor
    for contractor in contractors:
        contractor.total_paid = contractor.payments.filter(status='Paid').aggregate(Sum('amount'))['amount__sum'] or 0
        contractor.pending_amount = contractor.payments.filter(status='Pending').aggregate(Sum('amount'))['amount__sum'] or 0
    
    return render(request, 'finance/contractor_list.html', {'contractors': contractors})

class ContractorCreateView(CreateView):
    model = Contractor
    fields = ['name', 'specialty', 'contact_details']
    template_name = 'finance/contractor_form.html'
    success_url = reverse_lazy('contractor_list')

class ContractorUpdateView(UpdateView):
    model = Contractor
    fields = ['name', 'specialty', 'contact_details']
    template_name = 'finance/contractor_form.html'
    success_url = reverse_lazy('contractor_list')

class ContractorDetailView(DetailView):
    model = Contractor
    template_name = 'finance/contractor_detail.html'
    context_object_name = 'contractor'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        contractor = self.object
        context['payments'] = contractor.payments.all().order_by('-date')
        context['total_paid'] = contractor.payments.filter(status='Paid').aggregate(Sum('amount'))['amount__sum'] or 0
        context['pending_amount'] = contractor.payments.filter(status='Pending').aggregate(Sum('amount'))['amount__sum'] or 0
        return context


def payment_list(request):
    payments = Payment.objects.all().order_by('-date')
    return render(request, 'finance/payment_list.html', {'payments': payments})

class PaymentCreateView(CreateView):
    model = Payment
    fields = ['project', 'contractor', 'amount', 'date', 'status']
    template_name = 'finance/payment_form.html'
    success_url = reverse_lazy('payment_list')

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['projects'] = Project.objects.all()
        context['contractors'] = Contractor.objects.all()
        return context
