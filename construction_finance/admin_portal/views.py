from functools import wraps
from urllib.parse import urlencode

from django.contrib.auth import authenticate, login, logout as auth_logout
from django.contrib import messages
from django.db.models import Count, Q, Sum
from django.shortcuts import redirect, render
from django.urls import reverse
from django.utils import timezone

from accounts.models import User
from projects.models import Project
from finance.models import Expense, Payment

from .forms import AdminPortalUserForm
from .models import AdminAccount


ADMIN_SESSION_KEY = 'admin_portal_account_id'
FRONTEND_ROLE_VALUES = ('project_manager', 'accountant')


def _is_backend_admin(user):
    if not user or not user.is_authenticated:
        return False
    return user.is_superuser or user.is_staff or getattr(user, 'role', '') == 'admin'


def _get_admin_account(request):
    admin_id = request.session.get(ADMIN_SESSION_KEY)
    if not admin_id:
        return None
    try:
        return AdminAccount.objects.get(pk=admin_id, is_active=True)
    except AdminAccount.DoesNotExist:
        request.session.pop(ADMIN_SESSION_KEY, None)
        return None


def admin_portal_required(view_func):
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        admin_account = _get_admin_account(request)
        if admin_account:
            request.admin_account = admin_account
            request.backend_admin_user = None
            return view_func(request, *args, **kwargs)

        if _is_backend_admin(request.user):
            request.admin_account = None
            request.backend_admin_user = request.user
            return view_func(request, *args, **kwargs)

        return redirect('admin_portal_login')

    return wrapper


# ✅ FIXED LOGIN VIEW
def login_view(request):
    if _is_backend_admin(request.user):
        return redirect('admin_portal_users')

    if _get_admin_account(request):
        return redirect('admin_portal_users')

    if request.method == 'POST':
        username = (request.POST.get('username') or '').strip()
        password = request.POST.get('password') or ''

        backend_admin_user = authenticate(request, username=username, password=password)
        if backend_admin_user and backend_admin_user.is_active and _is_backend_admin(backend_admin_user):
            login(request, backend_admin_user)
            return redirect('admin_portal_users')

        try:
            admin_account = AdminAccount.objects.get(username=username, is_active=True)
        except AdminAccount.DoesNotExist:
            messages.error(request, 'Invalid username or password.')
            return redirect('admin_portal_login')   # ✅ FIX

        if not admin_account.check_password(password):
            messages.error(request, 'Invalid username or password.')
            return redirect('admin_portal_login')   # ✅ FIX

        request.session[ADMIN_SESSION_KEY] = admin_account.id
        return redirect('admin_portal_users')

    return render(request, 'admin_portal/login.html')


def register_view(request):
    messages.info(request, 'Backend account creation is not available from this interface.')
    return redirect('admin_portal_login')


def logout_view(request):
    request.session.pop(ADMIN_SESSION_KEY, None)
    if request.user.is_authenticated:
        auth_logout(request)
    return redirect('admin_portal_login')


def _frontend_users():
    return User.objects.filter(role__in=FRONTEND_ROLE_VALUES)


def _users_page_url(*, selected_user_id=None, query=''):
    params = {}
    if selected_user_id:
        params['user_id'] = selected_user_id
    if query:
        params['q'] = query

    base_url = reverse('admin_portal_users')
    if not params:
        return base_url
    return f'{base_url}?{urlencode(params)}'


@admin_portal_required
def users_view(request):
    selected_user_id = (request.GET.get('user_id') or request.POST.get('user_id') or '').strip()
    query = (request.GET.get('q') or request.POST.get('q') or '').strip()

    users = _frontend_users().annotate(project_count=Count('managed_projects', distinct=True)).order_by('username')
    if query:
        users = users.filter(
            Q(username__icontains=query)
            | Q(first_name__icontains=query)
            | Q(last_name__icontains=query)
            | Q(email__icontains=query)
        )

    total_users = users.count()
    role_counts = {
        'project_manager': users.filter(role='project_manager').count(),
        'accountant': users.filter(role='accountant').count(),
    }

    assigned_project_total = sum(user.project_count for user in users)

    return render(request, 'admin_portal/users.html', {
        'admin_account': request.admin_account,
        'backend_admin_user': getattr(request, 'backend_admin_user', None),
        'users': users,
        'total_users': total_users,
        'query': query,
        'role_counts': role_counts,
        'assigned_project_total': assigned_project_total,
    })


@admin_portal_required
def dashboard_view(request):
    all_projects = Project.objects.all().order_by('name')

    total_projects = all_projects.count()
    total_budget = sum((project.total_budget or 0) for project in all_projects)

    all_expenses = Expense.objects.all()
    total_spent = all_expenses.aggregate(total=Sum('amount'))['total'] or 0

    all_payments = Payment.objects.all()
    pending_payments = all_payments.filter(status='Pending').count()
    paid_payments = all_payments.filter(status='Paid').count()

    remaining_budget = total_budget - total_spent
    budget_utilization_percent = (
        (float(total_spent) / float(total_budget) * 100) if total_budget else 0
    )

    context = {
        'admin_account': request.admin_account,
        'backend_admin_user': getattr(request, 'backend_admin_user', None),
        'total_projects': total_projects,
        'total_budget': total_budget,
        'total_spent': total_spent,
        'remaining_budget': remaining_budget,
        'pending_payments': pending_payments,
        'paid_payments': paid_payments,
        'budget_utilization_percent': budget_utilization_percent,
    }

    return render(request, 'admin_portal/dashboard.html', context)