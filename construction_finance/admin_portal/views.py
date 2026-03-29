from functools import wraps

from django.contrib.auth import authenticate, login, logout as auth_logout
from django.contrib import messages
from django.db.models import Count, Q, Sum
from django.shortcuts import redirect, render

from accounts.models import User
from projects.models import Project
from finance.models import Expense, Payment

from .models import AdminAccount
from .forms import AdminPortalUserForm   # ✅ IMPORTANT


ADMIN_SESSION_KEY = 'admin_portal_account_id'
FRONTEND_ROLE_VALUES = ('project_manager', 'accountant')


# ================= AUTH HELPERS ================= #

def _is_backend_admin(user):
    return user and user.is_authenticated and (
        user.is_superuser or user.is_staff or getattr(user, 'role', '') == 'admin'
    )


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


# ================= LOGIN ================= #

def login_view(request):
    if _is_backend_admin(request.user) or _get_admin_account(request):
        return redirect('admin_portal_users')

    if request.method == 'POST':
        username = (request.POST.get('username') or '').strip()
        password = request.POST.get('password') or ''

        user = authenticate(request, username=username, password=password)
        if user and user.is_active and _is_backend_admin(user):
            login(request, user)
            return redirect('admin_portal_users')

        try:
            admin_account = AdminAccount.objects.get(username=username, is_active=True)
            if admin_account.check_password(password):
                request.session[ADMIN_SESSION_KEY] = admin_account.id
                return redirect('admin_portal_users')
        except AdminAccount.DoesNotExist:
            pass

        messages.error(request, "Invalid username or password")

    return render(request, 'admin_portal/login.html')


# ================= LOGOUT ================= #

def logout_view(request):
    request.session.pop(ADMIN_SESSION_KEY, None)

    if request.user.is_authenticated:
        auth_logout(request)

    return redirect('admin_portal_login')


# ================= USERS ================= #

def _frontend_users():
    return User.objects.filter(role__in=FRONTEND_ROLE_VALUES)


@admin_portal_required
def users_view(request):
    query = (request.GET.get('q') or '').strip()
    user_id = request.GET.get('user_id')

    users = _frontend_users().annotate(
        project_count=Count('managed_projects', distinct=True)
    ).order_by('username')

    if query:
        users = users.filter(
            Q(username__icontains=query) |
            Q(first_name__icontains=query) |
            Q(last_name__icontains=query) |
            Q(email__icontains=query)
        )

    selected_user = None
    selected_user_projects = []
    selected_user_budget_total = 0
    selected_user_spent_total = 0
    selected_user_form = None

    if user_id:
        try:
            selected_user = User.objects.get(id=user_id)

            # ✅ Projects (correct relation)
            selected_user_projects = selected_user.managed_projects.all()

            # Budget
            selected_user_budget_total = sum(
                p.total_budget or 0 for p in selected_user_projects
            )

            # Spent
            for p in selected_user_projects:
                if hasattr(p, 'total_spent'):
                    selected_user_spent_total += p.total_spent or 0

            # ================= FORM =================

            if request.method == 'POST':
                action = request.POST.get('action')

                # UPDATE USER
                if action == 'update_user':
                    selected_user_form = AdminPortalUserForm(
                        request.POST,
                        instance=selected_user
                    )
                    if selected_user_form.is_valid():
                        selected_user_form.save()
                        messages.success(request, "User updated successfully")
                        return redirect(f'/app/users/?user_id={selected_user.id}')

                # DELETE USER
                elif action == 'delete_user':
                    selected_user.delete()
                    messages.success(request, "User deleted successfully")
                    return redirect('/app/users/')

            else:
                # PRE-FILL FORM
                selected_user_form = AdminPortalUserForm(instance=selected_user)

        except Exception:
            selected_user = None
            selected_user_projects = []

    total_users = users.count()

    role_counts = {
        'project_manager': users.filter(role='project_manager').count(),
        'accountant': users.filter(role='accountant').count(),
    }

    assigned_project_total = sum(user.project_count for user in users)

    return render(request, 'admin_portal/users.html', {
        'users': users,
        'query': query,

        # 🔥 FIXED EVERYTHING
        'selected_user': selected_user,
        'selected_user_projects': selected_user_projects,
        'selected_user_budget_total': selected_user_budget_total,
        'selected_user_spent_total': selected_user_spent_total,
        'selected_user_form': selected_user_form,

        'total_users': total_users,
        'role_counts': role_counts,
        'assigned_project_total': assigned_project_total,
    })


# ================= DASHBOARD ================= #

@admin_portal_required
def dashboard_view(request):
    try:
        total_projects = Project.objects.count()
        total_budget = sum(p.total_budget or 0 for p in Project.objects.all())

        total_spent = Expense.objects.aggregate(total=Sum('amount'))['total'] or 0

        pending_payments = Payment.objects.filter(status='Pending').count()
        paid_payments = Payment.objects.filter(status='Paid').count()

        remaining_budget = total_budget - total_spent
        utilization = (total_spent / total_budget * 100) if total_budget else 0

    except Exception:
        total_projects = total_budget = total_spent = 0
        pending_payments = paid_payments = 0
        remaining_budget = utilization = 0

    return render(request, 'admin_portal/dashboard.html', {
        'total_projects': total_projects,
        'total_budget': total_budget,
        'total_spent': total_spent,
        'remaining_budget': remaining_budget,
        'pending_payments': pending_payments,
        'paid_payments': paid_payments,
        'budget_utilization_percent': utilization,
    })
