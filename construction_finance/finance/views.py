import json
from datetime import date
from decimal import Decimal, InvalidOperation

from django.contrib.auth.decorators import login_required
from django.contrib.auth.mixins import LoginRequiredMixin
from django.db.models import Sum
from django.db.models.functions import TruncMonth
from django.http import JsonResponse
from django.shortcuts import render
from django.urls import reverse_lazy
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.views.generic.detail import DetailView
from django.views.generic.edit import CreateView, DeleteView, UpdateView

from projects.models import Project

from .models import Contractor, Expense, Payment


CATEGORY_FRONT_TO_MODEL = {
    'material': 'Material',
    'materials': 'Material',
    'labour': 'Labour',
    'equipment': 'Equipment',
    'transport': 'Transport',
    'misc': 'Misc',
    'miscellaneous': 'Misc',
}

CATEGORY_MODEL_TO_FRONT = {
    'Material': 'Material',
    'Labour': 'Labour',
    'Equipment': 'Equipment',
    'Transport': 'Transport',
    'Misc': 'Misc',
}


def _auth_required_json(request):
    if request.user.is_authenticated:
        return None
    return JsonResponse({'error': 'Authentication required.'}, status=401)


def _parse_json_payload(request):
    try:
        return json.loads(request.body.decode('utf-8') or '{}')
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def _parse_decimal(value, field_name):
    try:
        parsed = Decimal(str(value))
    except (InvalidOperation, TypeError):
        raise ValueError(f'{field_name} must be a valid number.')

    if parsed < 0:
        raise ValueError(f'{field_name} cannot be negative.')
    return parsed


def _parse_date(value, field_name='Date'):
    if not value:
        raise ValueError(f'{field_name} is required.')
    try:
        return date.fromisoformat(str(value))
    except ValueError:
        raise ValueError(f'{field_name} must be in YYYY-MM-DD format.')


def _normalize_category(value):
    key = str(value or '').strip().lower()
    return CATEGORY_FRONT_TO_MODEL.get(key)


def _serialize_contractor(contractor):
    return {
        'id': contractor.id,
        'name': contractor.name,
        'contact': contractor.contact_details,
        'specialty': contractor.specialty,
    }


def _serialize_expense(expense):
    return {
        'id': expense.id,
        'projectId': expense.project_id,
        'projectName': expense.project.name,
        'category': CATEGORY_MODEL_TO_FRONT.get(expense.category, expense.category),
        'amount': float(expense.amount or 0),
        'date': expense.date.isoformat(),
        'description': expense.description or '',
        'hasReceipt': bool(expense.receipt),
    }


def _serialize_payment(payment):
    return {
        'id': payment.id,
        'contractorId': payment.contractor_id,
        'contractorName': payment.contractor.name,
        'projectId': payment.project_id,
        'projectName': payment.project.name,
        'amount': float(payment.amount or 0),
        'date': payment.date.isoformat(),
        'status': payment.status,
    }


# ----------------------
# Template-based views
# ----------------------


@login_required
def expense_list(request):
    expenses = Expense.objects.filter(project__manager=request.user).select_related('project').order_by('-date')
    return render(request, 'finance/expense_list.html', {'expenses': expenses})


class ExpenseCreateView(LoginRequiredMixin, CreateView):
    model = Expense
    fields = ['project', 'category', 'amount', 'date', 'description', 'receipt']
    template_name = 'finance/expense_form.html'
    success_url = reverse_lazy('expense_list')

    def get_form(self, form_class=None):
        form = super().get_form(form_class)
        form.fields['project'].queryset = Project.objects.filter(manager=self.request.user).order_by('-created_at')
        return form

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['projects'] = Project.objects.filter(manager=self.request.user).order_by('-created_at')
        return context


@login_required
def contractor_list(request):
    contractors = Contractor.objects.filter(owner=request.user).order_by('name')
    for contractor in contractors:
        payments = contractor.payments.filter(project__manager=request.user)
        contractor.total_paid = payments.filter(status='Paid').aggregate(Sum('amount'))['amount__sum'] or 0
        contractor.pending_amount = payments.filter(status='Pending').aggregate(Sum('amount'))['amount__sum'] or 0

    return render(request, 'finance/contractor_list.html', {'contractors': contractors})


class ContractorCreateView(LoginRequiredMixin, CreateView):
    model = Contractor
    fields = ['name', 'specialty', 'contact_details']
    template_name = 'finance/contractor_form.html'
    success_url = reverse_lazy('contractor_list')

    def form_valid(self, form):
        form.instance.owner = self.request.user
        return super().form_valid(form)


class ContractorUpdateView(LoginRequiredMixin, UpdateView):
    model = Contractor
    fields = ['name', 'specialty', 'contact_details']
    template_name = 'finance/contractor_form.html'
    success_url = reverse_lazy('contractor_list')

    def get_queryset(self):
        return Contractor.objects.filter(owner=self.request.user)


class ContractorDeleteView(LoginRequiredMixin, DeleteView):
    model = Contractor
    template_name = 'finance/contractor_confirm_delete.html'
    success_url = reverse_lazy('contractor_list')

    def get_queryset(self):
        return Contractor.objects.filter(owner=self.request.user)


class ContractorDetailView(LoginRequiredMixin, DetailView):
    model = Contractor
    template_name = 'finance/contractor_detail.html'
    context_object_name = 'contractor'

    def get_queryset(self):
        return Contractor.objects.filter(owner=self.request.user)

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        contractor = self.object
        payments = contractor.payments.filter(project__manager=self.request.user).order_by('-date')
        context['payments'] = payments
        context['total_paid'] = payments.filter(status='Paid').aggregate(Sum('amount'))['amount__sum'] or 0
        context['pending_amount'] = payments.filter(status='Pending').aggregate(Sum('amount'))['amount__sum'] or 0
        return context


@login_required
def payment_list(request):
    payments = Payment.objects.filter(project__manager=request.user).select_related('project', 'contractor').order_by('-date')
    return render(request, 'finance/payment_list.html', {'payments': payments})


class PaymentCreateView(LoginRequiredMixin, CreateView):
    model = Payment
    fields = ['project', 'contractor', 'amount', 'date', 'status']
    template_name = 'finance/payment_form.html'
    success_url = reverse_lazy('payment_list')

    def get_form(self, form_class=None):
        form = super().get_form(form_class)
        form.fields['project'].queryset = Project.objects.filter(manager=self.request.user).order_by('-created_at')
        form.fields['contractor'].queryset = Contractor.objects.filter(owner=self.request.user).order_by('name')
        return form

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['projects'] = Project.objects.filter(manager=self.request.user).order_by('-created_at')
        context['contractors'] = Contractor.objects.filter(owner=self.request.user).order_by('name')
        return context


# ----------------------
# JSON APIs for frontend
# ----------------------


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_contractors(request):
    auth_error = _auth_required_json(request)
    if auth_error:
        return auth_error

    contractors_qs = Contractor.objects.filter(owner=request.user).order_by('name', 'id')

    if request.method == 'GET':
        return JsonResponse({'contractors': [_serialize_contractor(contractor) for contractor in contractors_qs]})

    payload = _parse_json_payload(request)
    if payload is None:
        return JsonResponse({'error': 'Invalid request body.'}, status=400)

    name = (payload.get('name') or '').strip()
    contact = (payload.get('contact') or '').strip()
    specialty = (payload.get('specialty') or '').strip()

    if not name:
        return JsonResponse({'error': 'Contractor name is required.'}, status=400)
    if not contact:
        return JsonResponse({'error': 'Contact is required.'}, status=400)
    if not specialty:
        return JsonResponse({'error': 'Specialty is required.'}, status=400)

    contractor = Contractor.objects.create(
        owner=request.user,
        name=name,
        contact_details=contact,
        specialty=specialty,
    )
    return JsonResponse({'contractor': _serialize_contractor(contractor)}, status=201)


@csrf_exempt
@require_http_methods(["PUT", "DELETE"])
def api_contractor_detail(request, pk):
    auth_error = _auth_required_json(request)
    if auth_error:
        return auth_error

    contractor = Contractor.objects.filter(pk=pk, owner=request.user).first()
    if not contractor:
        return JsonResponse({'error': 'Contractor not found.'}, status=404)

    if request.method == 'DELETE':
        contractor.delete()
        return JsonResponse({'message': 'Contractor deleted.'})

    payload = _parse_json_payload(request)
    if payload is None:
        return JsonResponse({'error': 'Invalid request body.'}, status=400)

    name = (payload.get('name') or '').strip()
    contact = (payload.get('contact') or '').strip()
    specialty = (payload.get('specialty') or '').strip()

    if not name:
        return JsonResponse({'error': 'Contractor name is required.'}, status=400)
    if not contact:
        return JsonResponse({'error': 'Contact is required.'}, status=400)
    if not specialty:
        return JsonResponse({'error': 'Specialty is required.'}, status=400)

    contractor.name = name
    contractor.contact_details = contact
    contractor.specialty = specialty
    contractor.save()

    return JsonResponse({'contractor': _serialize_contractor(contractor)})


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_expenses(request):
    auth_error = _auth_required_json(request)
    if auth_error:
        return auth_error

    expenses_qs = Expense.objects.filter(project__manager=request.user).select_related('project').order_by('-date', '-id')

    if request.method == 'GET':
        return JsonResponse({'expenses': [_serialize_expense(expense) for expense in expenses_qs]})

    payload = _parse_json_payload(request)
    if payload is None:
        return JsonResponse({'error': 'Invalid request body.'}, status=400)

    project_id = payload.get('projectId')
    category = _normalize_category(payload.get('category'))
    description = (payload.get('description') or '').strip()

    try:
        project = Project.objects.get(pk=project_id, manager=request.user)
    except (Project.DoesNotExist, TypeError, ValueError):
        return JsonResponse({'error': 'Project not found.'}, status=404)

    if not category:
        return JsonResponse({'error': 'Category is invalid.'}, status=400)

    try:
        amount = _parse_decimal(payload.get('amount'), 'Amount')
        expense_date = _parse_date(payload.get('date'))
    except ValueError as error:
        return JsonResponse({'error': str(error)}, status=400)

    expense = Expense.objects.create(
        project=project,
        category=category,
        amount=amount,
        date=expense_date,
        description=description,
    )
    return JsonResponse({'expense': _serialize_expense(expense)}, status=201)


@csrf_exempt
@require_http_methods(["PUT", "DELETE"])
def api_expense_detail(request, pk):
    auth_error = _auth_required_json(request)
    if auth_error:
        return auth_error

    expense = Expense.objects.select_related('project').filter(pk=pk, project__manager=request.user).first()
    if not expense:
        return JsonResponse({'error': 'Expense not found.'}, status=404)

    if request.method == 'DELETE':
        expense.delete()
        return JsonResponse({'message': 'Expense deleted.'})

    payload = _parse_json_payload(request)
    if payload is None:
        return JsonResponse({'error': 'Invalid request body.'}, status=400)

    project_id = payload.get('projectId')
    category = _normalize_category(payload.get('category'))
    description = (payload.get('description') or '').strip()

    try:
        project = Project.objects.get(pk=project_id, manager=request.user)
    except (Project.DoesNotExist, TypeError, ValueError):
        return JsonResponse({'error': 'Project not found.'}, status=404)

    if not category:
        return JsonResponse({'error': 'Category is invalid.'}, status=400)

    try:
        amount = _parse_decimal(payload.get('amount'), 'Amount')
        expense_date = _parse_date(payload.get('date'))
    except ValueError as error:
        return JsonResponse({'error': str(error)}, status=400)

    expense.project = project
    expense.category = category
    expense.amount = amount
    expense.date = expense_date
    expense.description = description
    expense.save()

    return JsonResponse({'expense': _serialize_expense(expense)})


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_payments(request):
    auth_error = _auth_required_json(request)
    if auth_error:
        return auth_error

    payments_qs = Payment.objects.filter(project__manager=request.user).select_related('project', 'contractor').order_by('-date', '-id')

    if request.method == 'GET':
        return JsonResponse({'payments': [_serialize_payment(payment) for payment in payments_qs]})

    payload = _parse_json_payload(request)
    if payload is None:
        return JsonResponse({'error': 'Invalid request body.'}, status=400)

    project_id = payload.get('projectId')
    contractor_id = payload.get('contractorId')
    status = str(payload.get('status') or '').strip().title()

    try:
        project = Project.objects.get(pk=project_id, manager=request.user)
    except (Project.DoesNotExist, TypeError, ValueError):
        return JsonResponse({'error': 'Project not found.'}, status=404)

    contractor = Contractor.objects.filter(pk=contractor_id, owner=request.user).first()
    if not contractor:
        return JsonResponse({'error': 'Contractor not found.'}, status=404)

    if status not in ('Paid', 'Pending'):
        return JsonResponse({'error': 'Status must be Paid or Pending.'}, status=400)

    try:
        amount = _parse_decimal(payload.get('amount'), 'Amount')
        payment_date = _parse_date(payload.get('date'))
    except ValueError as error:
        return JsonResponse({'error': str(error)}, status=400)

    payment = Payment.objects.create(
        project=project,
        contractor=contractor,
        amount=amount,
        date=payment_date,
        status=status,
    )
    return JsonResponse({'payment': _serialize_payment(payment)}, status=201)


@csrf_exempt
@require_http_methods(["PUT", "DELETE"])
def api_payment_detail(request, pk):
    auth_error = _auth_required_json(request)
    if auth_error:
        return auth_error

    payment = Payment.objects.select_related('project', 'contractor').filter(pk=pk, project__manager=request.user).first()
    if not payment:
        return JsonResponse({'error': 'Payment not found.'}, status=404)

    if request.method == 'DELETE':
        payment.delete()
        return JsonResponse({'message': 'Payment deleted.'})

    payload = _parse_json_payload(request)
    if payload is None:
        return JsonResponse({'error': 'Invalid request body.'}, status=400)

    project_id = payload.get('projectId')
    contractor_id = payload.get('contractorId')
    status = str(payload.get('status') or '').strip().title()

    try:
        project = Project.objects.get(pk=project_id, manager=request.user)
    except (Project.DoesNotExist, TypeError, ValueError):
        return JsonResponse({'error': 'Project not found.'}, status=404)

    contractor = Contractor.objects.filter(pk=contractor_id, owner=request.user).first()
    if not contractor:
        return JsonResponse({'error': 'Contractor not found.'}, status=404)

    if status not in ('Paid', 'Pending'):
        return JsonResponse({'error': 'Status must be Paid or Pending.'}, status=400)

    try:
        amount = _parse_decimal(payload.get('amount'), 'Amount')
        payment_date = _parse_date(payload.get('date'))
    except ValueError as error:
        return JsonResponse({'error': str(error)}, status=400)

    payment.project = project
    payment.contractor = contractor
    payment.amount = amount
    payment.date = payment_date
    payment.status = status
    payment.save()

    return JsonResponse({'payment': _serialize_payment(payment)})


@require_http_methods(["GET"])
def api_summary(request):
    auth_error = _auth_required_json(request)
    if auth_error:
        return auth_error

    projects = list(Project.objects.filter(manager=request.user).order_by('-created_at'))
    expenses_qs = Expense.objects.filter(project__manager=request.user)
    payments_qs = Payment.objects.filter(project__manager=request.user)

    total_budget = sum((project.total_budget or Decimal('0')) for project in projects)
    total_spent = expenses_qs.aggregate(total=Sum('amount'))['total'] or Decimal('0')
    remaining_budget = total_budget - total_spent
    predicted_final_cost = total_spent * Decimal('1.35')
    pending_payments = payments_qs.filter(status='Pending').count()

    project_spend_map = dict(
        expenses_qs.values_list('project_id').annotate(total=Sum('amount'))
    )

    budget_vs_actual = []
    for project in projects[:6]:
        budget_vs_actual.append({
            'name': project.name,
            'budget': float(project.total_budget or 0),
            'actual': float(project_spend_map.get(project.id) or 0),
        })

    monthly_expenses = []
    monthly_rows = (
        expenses_qs.annotate(month=TruncMonth('date'))
        .values('month')
        .annotate(total=Sum('amount'))
        .order_by('month')
    )
    for row in monthly_rows:
        month_value = row['month']
        if month_value is None:
            continue
        monthly_expenses.append({
            'month': month_value.strftime('%b %Y'),
            'amount': float(row['total'] or 0),
        })

    expense_distribution = []
    dist_rows = expenses_qs.values('category').annotate(total=Sum('amount')).order_by('category')
    for row in dist_rows:
        expense_distribution.append({
            'category': CATEGORY_MODEL_TO_FRONT.get(row['category'], row['category']),
            'amount': float(row['total'] or 0),
        })

    return JsonResponse({
        'totals': {
            'totalBudget': float(total_budget),
            'totalSpent': float(total_spent),
            'remainingBudget': float(remaining_budget),
            'predictedFinalCost': float(predicted_final_cost),
            'pendingPayments': pending_payments,
            'projectCount': len(projects),
            'expenseCount': expenses_qs.count(),
            'paymentCount': payments_qs.count(),
        },
        'budgetVsActual': budget_vs_actual,
        'monthlyExpenses': monthly_expenses,
        'expenseDistribution': expense_distribution,
    })
