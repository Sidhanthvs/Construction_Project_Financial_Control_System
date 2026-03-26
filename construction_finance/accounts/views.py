import json

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth import get_user_model
from django.contrib.auth.decorators import login_required
from django.shortcuts import render, redirect
from django.contrib import messages
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from finance.models import Payment
from projects.models import Project

from .forms import RegistrationForm

PUBLIC_AUTH_ROLES = {'project_manager', 'accountant'}


def register(request):
    if request.method == 'POST':
        post_data = request.POST.copy()
        post_data.setdefault('role', 'project_manager')
        form = RegistrationForm(post_data)
        if form.is_valid():
            form.save()
            messages.success(request, 'Account created successfully! You can now sign in.')
            return redirect('login')
    else:
        form = RegistrationForm()
    return render(request, 'accounts/register.html', {'form': form})


def logout_page(request):
    logout(request)
    return redirect('login')


def _user_payload(user):
    return {
        'id': user.id,
        'username': user.username,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'full_name': user.get_full_name() or user.username,
        'email': user.email,
        'role': getattr(user, 'role', ''),
        'is_staff': user.is_staff,
        'is_superuser': user.is_superuser,
    }


def _auth_required_json(request):
    if request.user.is_authenticated:
        return None
    return JsonResponse({'error': 'Authentication required.'}, status=401)


def _is_admin_user(user):
    return user.is_superuser or user.is_staff or getattr(user, 'role', '') == 'admin'


def _role_label(role_value):
    role_map = {
        'admin': 'Admin',
        'project_manager': 'Project Manager',
        'accountant': 'Accountant',
    }
    return role_map.get(role_value, role_value.replace('_', ' ').title())


def _selected_role_matches_user(user, selected_role):
    if not selected_role:
        return True
    if selected_role not in PUBLIC_AUTH_ROLES:
        return False
    return getattr(user, 'role', '') == selected_role


@login_required
def user_list(request):
    if not _is_admin_user(request.user):
        messages.error(request, 'Only admin users can access the user overview.')
        return redirect('dashboard')

    User = get_user_model()
    users = User.objects.prefetch_related('managed_projects').order_by('username')
    context_rows = []
    for user in users:
        projects = list(user.managed_projects.all())
        context_rows.append({
            'user': user,
            'project_count': len(projects),
            'projects': projects,
        })

    return render(request, 'accounts/user_list.html', {
        'total_users': users.count(),
        'rows': context_rows,
    })


@csrf_exempt
@require_POST
def api_login(request):
    try:
        payload = json.loads(request.body.decode('utf-8') or '{}')
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({'error': 'Invalid request body.'}, status=400)

    username = (payload.get('username') or '').strip()
    password = payload.get('password') or ''
    selected_role = (payload.get('role') or '').strip()

    if not username or not password:
        return JsonResponse({'error': 'Username and password are required.'}, status=400)

    user = authenticate(request, username=username, password=password)
    if not user:
        return JsonResponse({'error': 'Invalid username or password.'}, status=401)
    if not user.is_active:
        return JsonResponse({'error': 'This account is inactive.'}, status=403)
    if _is_admin_user(user):
        return JsonResponse(
            {'error': 'Admin accounts must sign in from the backend admin page.'},
            status=403,
        )
    if not _selected_role_matches_user(user, selected_role):
        return JsonResponse(
            {
                'error': f'This account does not match the selected role: {_role_label(selected_role)}.'
            },
            status=403,
        )

    login(request, user)
    return JsonResponse({'message': 'Login successful.', 'user': _user_payload(user)})


@csrf_exempt
@require_POST
def api_register(request):
    try:
        payload = json.loads(request.body.decode('utf-8') or '{}')
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({'error': 'Invalid request body.'}, status=400)

    form = RegistrationForm(payload)
    if not form.is_valid():
        return JsonResponse({'error': 'Validation failed.', 'field_errors': form.errors}, status=400)

    user = form.save()
    return JsonResponse({
        'message': 'Registration successful.',
        'user': _user_payload(user),
    }, status=201)


@csrf_exempt
@require_POST
def api_logout(request):
    logout(request)
    return JsonResponse({'message': 'Logout successful.'})


@require_GET
def api_session(request):
    if not request.user.is_authenticated:
        return JsonResponse({'authenticated': False})
    return JsonResponse({'authenticated': True, 'user': _user_payload(request.user)})


@require_GET
def api_notifications(request):
    auth_error = _auth_required_json(request)
    if auth_error:
        return auth_error

    project_scope = Project.objects.filter(manager=request.user)
    pending_payments = Payment.objects.filter(project__manager=request.user, status='Pending').count()
    delayed_projects = Project.objects.filter(
        manager=request.user,
        end_date__lt=timezone.now().date()
    ).exclude(status='completed').count()
    total_projects = project_scope.count()

    notifications = []
    if pending_payments:
        notifications.append({
            'id': 'pending_payments',
            'type': 'warning',
            'message': f'{pending_payments} contractor payment(s) are pending approval.',
        })
    if delayed_projects:
        notifications.append({
            'id': 'delayed_projects',
            'type': 'danger',
            'message': f'{delayed_projects} project(s) have passed end date and are still not completed.',
        })
    notifications.append({
        'id': 'project_summary',
        'type': 'info',
        'message': f'{total_projects} total project(s) tracked in the system.',
    })

    return JsonResponse({
        'unread_count': len(notifications),
        'notifications': notifications,
    })


@require_GET
def api_admin_user_projects(request):
    auth_error = _auth_required_json(request)
    if auth_error:
        return auth_error

    if not _is_admin_user(request.user):
        return JsonResponse({'error': 'Forbidden'}, status=403)

    User = get_user_model()
    users = User.objects.prefetch_related('managed_projects').order_by('username')

    user_project_rows = []
    for user in users:
        managed_projects = list(user.managed_projects.all())
        user_project_rows.append({
            'id': user.id,
            'username': user.username,
            'full_name': user.get_full_name() or user.username,
            'role': getattr(user, 'role', ''),
            'project_count': len(managed_projects),
            'projects': [project.name for project in managed_projects],
        })

    return JsonResponse({
        'total_users': users.count(),
        'rows': user_project_rows,
    })
