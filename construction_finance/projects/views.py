from django.shortcuts import render, get_object_or_404
from .models import Project
from django.db.models import Sum

from django.views.generic.edit import CreateView, UpdateView, DeleteView
from django.urls import reverse_lazy

def project_list(request):
    projects = Project.objects.all()
    # Calculate spent for each project
    for p in projects:
        p.spent = p.expenses.aggregate(total=Sum('amount'))['total'] or 0
        p.progress = min(100, int((p.spent / p.total_budget * 100))) if p.total_budget > 0 else 0
    return render(request, 'projects/project_list.html', {'projects': projects})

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

class ProjectCreateView(CreateView):
    model = Project
    fields = ['name', 'client_name', 'start_date', 'end_date', 'status']
    template_name = 'projects/project_form.html'
    success_url = reverse_lazy('project_list')

class ProjectUpdateView(UpdateView):
    model = Project
    fields = ['name', 'client_name', 'start_date', 'end_date', 'status']
    template_name = 'projects/project_form.html'
    success_url = reverse_lazy('project_list')

class ProjectDeleteView(DeleteView):
    model = Project
    template_name = 'projects/project_confirm_delete.html'
    success_url = reverse_lazy('project_list')
