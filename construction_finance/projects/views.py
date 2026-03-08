import json
from datetime import date
from decimal import Decimal, InvalidOperation

from django.http import JsonResponse
from django.shortcuts import render, get_object_or_404, redirect
from .models import Project, Budget
from .forms import ProjectForm, BudgetForm
from django.db.models import Sum
from django.contrib.auth.decorators import login_required
from django.contrib.auth.mixins import LoginRequiredMixin
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from django.views.generic.edit import DeleteView
from django.urls import reverse_lazy


@login_required
def project_list(request):
    projects = Project.objects.all()
    # Calculate spent for each project
    for p in projects:
        p.spent = p.expenses.aggregate(total=Sum('amount'))['total'] or 0
        p.progress = min(100, int((p.spent / p.total_budget * 100))) if p.total_budget > 0 else 0
    return render(request, 'projects/project_list.html', {'projects': projects})


@login_required
def project_detail(request, pk):
    project = get_object_or_404(Project, pk=pk)
    expenses = project.expenses.order_by('-date')[:10]

    project.spent = project.expenses.aggregate(total=Sum('amount'))['total'] or 0
    project.remaining = project.total_budget - project.spent

    # Simple Duration calc (approx)
    if project.end_date and project.start_date:
        project.duration_months = (project.end_date.year - project.start_date.year) * 12 + project.end_date.month - project.start_date.month
    else:
        project.duration_months = 0

    return render(request, 'projects/project_detail.html', {'project': project, 'expenses': expenses})


@login_required
def project_create(request):
    if request.method == 'POST':
        form = ProjectForm(request.POST)
        budget_form = BudgetForm(request.POST)
        if form.is_valid() and budget_form.is_valid():
            project = form.save(commit=False)
            if not project.manager:
                project.manager = request.user
            project.save()
            budget = budget_form.save(commit=False)
            budget.project = project
            budget.save()
            return redirect('project_list')
    else:
        form = ProjectForm()
        budget_form = BudgetForm()
    return render(request, 'projects/project_form.html', {
        'form': form,
        'budget_form': budget_form,
    })


@login_required
def project_update(request, pk):
    project = get_object_or_404(Project, pk=pk)
    # Get or create the budget for this project
    budget, created = Budget.objects.get_or_create(project=project)

    if request.method == 'POST':
        form = ProjectForm(request.POST, instance=project)
        budget_form = BudgetForm(request.POST, instance=budget)
        if form.is_valid() and budget_form.is_valid():
            form.save()
            budget_form.save()
            return redirect('project_list')
    else:
        form = ProjectForm(instance=project)
        budget_form = BudgetForm(instance=budget)
    return render(request, 'projects/project_form.html', {
        'form': form,
        'budget_form': budget_form,
        'object': project,
    })


class ProjectDeleteView(LoginRequiredMixin, DeleteView):
    model = Project
    template_name = 'projects/project_confirm_delete.html'
    success_url = reverse_lazy('project_list')


def _status_to_model(status_value):
    value = (status_value or '').strip().lower()
    if value in ('completed',):
        return 'completed'
    if value in ('planning',):
        return 'planning'
    if value in ('on_hold', 'on hold'):
        return 'on_hold'
    return 'in_progress'


def _status_to_frontend(status_value):
    if status_value == 'completed':
        return 'Completed'
    return 'Active'


def _serialize_project(project):
    total_budget = project.total_budget or Decimal('0')
    return {
        'id': project.id,
        'name': project.name,
        'client': project.client_name,
        'startDate': project.start_date.isoformat(),
        'endDate': project.end_date.isoformat(),
        'totalBudget': float(total_budget),
        'status': _status_to_frontend(project.status),
    }


def _auth_required(request):
    if request.user.is_authenticated:
        return None
    return JsonResponse({'error': 'Authentication required.'}, status=401)


def _parse_json_payload(request):
    try:
        return json.loads(request.body.decode('utf-8') or '{}')
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def _save_project_from_payload(project, payload, owner):
    try:
        total_budget = Decimal(str(payload.get('totalBudget', '0')))
    except (InvalidOperation, TypeError):
        raise ValueError('Invalid total budget.')

    if total_budget < 0:
        raise ValueError('Total budget cannot be negative.')

    name = (payload.get('name') or '').strip()
    client = (payload.get('client') or '').strip()
    start_date = payload.get('startDate')
    end_date = payload.get('endDate')

    if not name:
        raise ValueError('Project name is required.')
    if not client:
        raise ValueError('Client is required.')
    if not start_date or not end_date:
        raise ValueError('Start date and end date are required.')

    try:
        start_date_value = date.fromisoformat(start_date)
        end_date_value = date.fromisoformat(end_date)
    except ValueError:
        raise ValueError('Dates must be in YYYY-MM-DD format.')

    project.name = name
    project.client_name = client
    project.start_date = start_date_value
    project.end_date = end_date_value
    project.status = _status_to_model(payload.get('status'))
    project.manager = owner
    project.save()

    budget, _ = Budget.objects.get_or_create(project=project)
    budget.material_cost = total_budget
    budget.labour_cost = Decimal('0')
    budget.equipment_cost = Decimal('0')
    budget.miscellaneous_cost = Decimal('0')
    budget.save()

    return project


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_projects(request):
    auth_error = _auth_required(request)
    if auth_error:
        return auth_error

    if request.method == 'GET':
        projects = Project.objects.filter(manager=request.user).order_by('-created_at')
        return JsonResponse({'projects': [_serialize_project(project) for project in projects]})

    payload = _parse_json_payload(request)
    if payload is None:
        return JsonResponse({'error': 'Invalid request body.'}, status=400)

    try:
        project = _save_project_from_payload(Project(), payload, request.user)
    except ValueError as error:
        return JsonResponse({'error': str(error)}, status=400)

    return JsonResponse({'project': _serialize_project(project)}, status=201)


@csrf_exempt
@require_http_methods(["GET", "PUT", "DELETE"])
def api_project_detail(request, pk):
    auth_error = _auth_required(request)
    if auth_error:
        return auth_error

    try:
        project = Project.objects.get(pk=pk, manager=request.user)
    except Project.DoesNotExist:
        return JsonResponse({'error': 'Project not found.'}, status=404)

    if request.method == 'GET':
        return JsonResponse({'project': _serialize_project(project)})

    if request.method == 'DELETE':
        project.delete()
        return JsonResponse({'message': 'Project deleted.'})

    payload = _parse_json_payload(request)
    if payload is None:
        return JsonResponse({'error': 'Invalid request body.'}, status=400)

    try:
        project = _save_project_from_payload(project, payload, request.user)
    except ValueError as error:
        return JsonResponse({'error': str(error)}, status=400)

    return JsonResponse({'project': _serialize_project(project)})
