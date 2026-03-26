import io

import pandas as pd
from django.contrib.auth import get_user_model
from django.contrib.auth.decorators import login_required
from django.db.models import Sum
from django.db.models.functions import TruncMonth
from django.http import HttpResponse
from django.shortcuts import render
from django.utils import timezone
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

from finance.models import Expense, Payment
from projects.models import Project


def _is_admin_user(user):
    return user.is_superuser or user.is_staff or getattr(user, 'role', '') == 'admin'


@login_required
def dashboard(request):
    is_admin_user = _is_admin_user(request.user)
    project_scope = Project.objects.all()
    if not is_admin_user:
        project_scope = project_scope.filter(manager=request.user)
    project_scope = project_scope.order_by('name')

    expense_scope = Expense.objects.filter(project__in=project_scope)
    payment_scope = Payment.objects.filter(project__in=project_scope)

    project_count = project_scope.count()
    total_budget = sum((project.total_budget or 0) for project in project_scope)
    total_spent = expense_scope.aggregate(total=Sum('amount'))['total'] or 0
    remaining_budget = total_budget - total_spent
    predicted_final_cost = float(total_spent) * 1.35 if total_spent else 0
    pending_payments_count = payment_scope.filter(status='Pending').count()
    delayed_projects_count = project_scope.filter(end_date__lt=timezone.now().date()).exclude(
        status='completed'
    ).count()
    budget_utilization_percent = (
        (float(total_spent) / float(total_budget) * 100) if total_budget else 0
    )

    budget_labels = []
    budget_values = []
    actual_values = []
    for project in project_scope[:5]:
        budget_labels.append(f"{project.name[:15]}..." if len(project.name) > 15 else project.name)
        budget_values.append(float(project.total_budget) if hasattr(project, 'budget') else 0)
        spent_amount = project.expenses.aggregate(total=Sum('amount'))['total'] or 0
        actual_values.append(float(spent_amount))

    budget_data = {
        'labels': budget_labels,
        'budget': budget_values,
        'actual': actual_values,
    }

    monthly_stats = (
        expense_scope.annotate(month=TruncMonth('date'))
        .values('month')
        .annotate(total=Sum('amount'))
        .order_by('month')
    )
    expense_trend_data = {
        'months': [entry['month'].strftime('%b %Y') for entry in monthly_stats],
        'values': [float(entry['total']) for entry in monthly_stats],
    }

    dist_stats = expense_scope.values('category').annotate(total=Sum('amount'))
    expense_dist_data = {
        'labels': [entry['category'] for entry in dist_stats],
        'values': [float(entry['total']) for entry in dist_stats],
    }

    total_users = 0
    user_project_summary = []
    if is_admin_user:
        User = get_user_model()
        users = User.objects.prefetch_related('managed_projects').order_by('username')
        total_users = users.count()
        for user in users:
            managed_projects = list(user.managed_projects.all())
            user_project_summary.append(
                {
                    'full_name': user.get_full_name() or user.username,
                    'username': user.username,
                    'role': getattr(user, 'role', ''),
                    'role_display': (
                        user.get_role_display()
                        if hasattr(user, 'get_role_display')
                        else getattr(user, 'role', '')
                    ),
                    'project_count': len(managed_projects),
                    'projects': [project.name for project in managed_projects],
                }
            )

    context = {
        'total_budget': total_budget / 1000000,
        'total_spent': total_spent / 1000000,
        'remaining_budget': remaining_budget / 1000000,
        'predicted_cost': predicted_final_cost / 1000000,
        'project_count': project_count,
        'pending_payments_count': pending_payments_count,
        'delayed_projects_count': delayed_projects_count,
        'budget_utilization_percent': budget_utilization_percent,
        'budget_data': budget_data,
        'expense_trend_data': expense_trend_data,
        'expense_dist_data': expense_dist_data,
        'is_admin_user': is_admin_user,
        'total_users': total_users,
        'user_project_summary': user_project_summary,
    }
    return render(request, 'dashboard.html', context)


@login_required
def reports_page(request):
    return render(request, 'reports/reports.html')


@login_required
def export_projects_pdf(request):
    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=letter)
    pdf.drawString(100, 750, 'Construction Project Financial Summary')
    pdf.drawString(100, 730, '------------------------------------------------')

    y_position = 700
    project_scope = Project.objects.all()
    if not _is_admin_user(request.user):
        project_scope = project_scope.filter(manager=request.user)

    for project in project_scope.order_by('name'):
        spent_amount = project.expenses.aggregate(total=Sum('amount'))['total'] or 0
        pdf.drawString(100, y_position, f'Project: {project.name}')
        # ReportLab's default font support is limited, so use ASCII currency text here.
        pdf.drawString(
            100,
            y_position - 15,
            f'Budget: Rs. {project.total_budget:,.2f} | Spent: Rs. {spent_amount:,.2f}',
        )
        y_position -= 40
        if y_position < 100:
            pdf.showPage()
            y_position = 750

    pdf.showPage()
    pdf.save()

    buffer.seek(0)
    return HttpResponse(buffer, content_type='application/pdf')


@login_required
def export_expenses_excel(request):
    expenses_qs = Expense.objects.all()
    if not _is_admin_user(request.user):
        expenses_qs = expenses_qs.filter(project__manager=request.user)

    expenses = expenses_qs.values('date', 'project__name', 'category', 'amount', 'description')
    dataframe = pd.DataFrame(list(expenses))
    if not dataframe.empty:
        dataframe.columns = ['Date', 'Project', 'Category', 'Amount', 'Description']

    response = HttpResponse(
        content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
    response['Content-Disposition'] = 'attachment; filename=expenses_report.xlsx'

    if not dataframe.empty:
        with pd.ExcelWriter(response, engine='xlsxwriter') as writer:
            dataframe.to_excel(writer, index=False, sheet_name='Expenses')
    else:
        pd.DataFrame().to_excel(response, index=False)

    return response
