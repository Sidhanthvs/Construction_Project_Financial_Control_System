from django.shortcuts import render, get_object_or_404, redirect
from .models import Project, Budget
from .forms import ProjectForm, BudgetForm
from django.db.models import Sum
from django.contrib.auth.decorators import login_required
from django.contrib.auth.mixins import LoginRequiredMixin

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
            project = form.save()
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
