from functools import wraps

from django.contrib import messages
from django.shortcuts import redirect, render

from accounts.models import User
from projects.models import Project

from .models import AdminAccount


ADMIN_SESSION_KEY = 'admin_portal_account_id'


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

        if not admin_account:
            return redirect('admin_portal_login')

        return view_func(request, *args, **kwargs)

    return wrapper


def login_view(request):
    if _is_backend_admin(request.user):
        return redirect('admin_portal_users')

    if _get_admin_account(request):
        return redirect('admin_portal_users')

    if request.method == 'POST':
        username = (request.POST.get('username') or '').strip()
        password = request.POST.get('password') or ''

        try:
            admin_account = AdminAccount.objects.get(username=username, is_active=True)
        except AdminAccount.DoesNotExist:
            messages.error(request, 'Invalid username or password.')
            return render(request, 'admin_portal/login.html')

        if not admin_account.check_password(password):
            messages.error(request, 'Invalid username or password.')
            return render(request, 'admin_portal/login.html')

        request.session[ADMIN_SESSION_KEY] = admin_account.id
        return redirect('admin_portal_users')

    return render(request, 'admin_portal/login.html')


def register_view(request):
    if _is_backend_admin(request.user):
        return redirect('admin_portal_users')

    if _get_admin_account(request):
        return redirect('admin_portal_users')

    if request.method == 'POST':
        username = (request.POST.get('username') or '').strip()
        display_name = (request.POST.get('display_name') or '').strip()
        password = request.POST.get('password') or ''
        confirm_password = request.POST.get('confirm_password') or ''

        if not username:
            messages.error(request, 'Username is required.')
            return render(request, 'admin_portal/register.html')
        if not password:
            messages.error(request, 'Password is required.')
            return render(request, 'admin_portal/register.html')
        if password != confirm_password:
            messages.error(request, 'Passwords do not match.')
            return render(request, 'admin_portal/register.html')
        if AdminAccount.objects.filter(username=username).exists():
            messages.error(request, 'This username already exists.')
            return render(request, 'admin_portal/register.html')

        account = AdminAccount(username=username, display_name=display_name, is_active=True)
        account.set_password(password)
        account.save()
        messages.success(request, 'Admin portal account created. Please login.')
        return redirect('admin_portal_login')

    return render(request, 'admin_portal/register.html')


def logout_view(request):
    request.session.pop(ADMIN_SESSION_KEY, None)
    return redirect('admin_portal_login')


@admin_portal_required
def users_view(request):
    selected_user_id = request.GET.get('user_id')

    users = User.objects.order_by('username')
    total_users = users.count()

    selected_user = None
    selected_user_projects = []

    if selected_user_id:
        try:
            selected_user = users.get(pk=selected_user_id)
            selected_user_projects = Project.objects.filter(manager=selected_user).order_by('name')
        except User.DoesNotExist:
            selected_user = None
            selected_user_projects = []

    return render(request, 'admin_portal/users.html', {
        'admin_account': request.admin_account,
        'backend_admin_user': getattr(request, 'backend_admin_user', None),
        'users': users,
        'total_users': total_users,
        'selected_user': selected_user,
        'selected_user_projects': selected_user_projects,
    })
