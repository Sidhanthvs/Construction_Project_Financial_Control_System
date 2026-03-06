from django.shortcuts import render
from .models import Expense, Contractor, Payment
from django.contrib.auth.decorators import login_required
from django.contrib.auth.mixins import LoginRequiredMixin

from django.views.generic.edit import CreateView, UpdateView, DeleteView
from django.views.generic.detail import DetailView
from django.urls import reverse_lazy
from django.db.models import Sum
from projects.models import Project
from decimal import Decimal
from accounts.decorators import AccountantRequiredMixin, accountant_required

@login_required
def expense_list(request):
    expenses = Expense.objects.all().order_by('-date')
    return render(request, 'finance/expense_list.html', {'expenses': expenses})

class ExpenseCreateView(LoginRequiredMixin, CreateView):
    model = Expense
    fields = ['project', 'category', 'amount', 'date', 'description', 'receipt']
    template_name = 'finance/expense_form.html'
    success_url = reverse_lazy('expense_list')

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['projects'] = Project.objects.all()
        return context

    def form_valid(self, form):
        response = super().form_valid(form)
        project = form.instance.project
        # Check budget vs actual
        total_expenses = project.expenses.aggregate(total=Sum('amount'))['total'] or 0
        if project.estimated_cost and total_expenses > project.estimated_cost:
            # Check if alert already exists to prevent duplicate
            from .models import RiskAlert
            recent_alert = RiskAlert.objects.filter(project=project, severity='high', is_resolved=False).exists()
            if not recent_alert:
                RiskAlert.objects.create(
                    project=project,
                    message=f"Budget Overrun! Total expenses (Rs.{total_expenses}) exceeded estimated cost (Rs.{project.estimated_cost}).",
                    severity='high'
                )
        elif project.estimated_cost and total_expenses > (project.estimated_cost * Decimal('0.9')):
             from .models import RiskAlert
             recent_alert = RiskAlert.objects.filter(project=project, severity='medium', is_resolved=False).exists()
             if not recent_alert:
                 RiskAlert.objects.create(
                     project=project,
                     message=f"Budget Warning! Total expenses (Rs.{total_expenses}) is at 90% of estimated cost (Rs.{project.estimated_cost}).",
                     severity='medium'
                 )
        return response

@login_required
def contractor_list(request):
    contractors = Contractor.objects.all()
    # Calculate totals for each contractor
    for contractor in contractors:
        contractor.total_paid = contractor.payments.filter(status='Paid').aggregate(Sum('amount'))['amount__sum'] or 0
        contractor.pending_amount = contractor.payments.filter(status='Pending').aggregate(Sum('amount'))['amount__sum'] or 0
    
    return render(request, 'finance/contractor_list.html', {'contractors': contractors})

class ContractorCreateView(LoginRequiredMixin, CreateView):
    model = Contractor
    fields = ['name', 'specialty', 'contact_details']
    template_name = 'finance/contractor_form.html'
    success_url = reverse_lazy('contractor_list')

class ContractorUpdateView(LoginRequiredMixin, UpdateView):
    model = Contractor
    fields = ['name', 'specialty', 'contact_details']
    template_name = 'finance/contractor_form.html'
    success_url = reverse_lazy('contractor_list')

class ContractorDeleteView(LoginRequiredMixin, DeleteView):
    model = Contractor
    template_name = 'finance/contractor_confirm_delete.html'
    success_url = reverse_lazy('contractor_list')

class ContractorDetailView(LoginRequiredMixin, DetailView):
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


@login_required
def payment_list(request):
    payments = Payment.objects.all().order_by('-date')
    return render(request, 'finance/payment_list.html', {'payments': payments})

class PaymentCreateView(LoginRequiredMixin, CreateView):
    model = Payment
    fields = ['project', 'contractor', 'amount', 'date', 'status']
    template_name = 'finance/payment_form.html'
    success_url = reverse_lazy('payment_list')

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['projects'] = Project.objects.all()
        context['contractors'] = Contractor.objects.all()
        return context
