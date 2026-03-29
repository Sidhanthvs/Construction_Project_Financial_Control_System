from functools import wraps

from django.contrib import messages
from django.db.models import Count, Q
from django.shortcuts import redirect, render

from accounts.models import User
from projects.models import Project
from .models import AdminAccount

ADMIN_SESSION_KEY = 'admin_portal_account_id'

# ================= HELPERS =================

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

# ================= DECORATOR =================

def admin_portal_required(view_func):
@wraps(view_func)
def wrapper(request, *args, **kwargs):
admin_account = _get_admin_account(request)

```
    if admin_account:
        request.admin_account = admin_account
        request.backend_admin_user = None
        return view_func(request, *args, **kwargs)

    if _is_backend_admin(request.user):
        request.admin_account = None
        request.backend_admin_user = request.user
        return view_func(request, *args, **kwargs)

    return redirect('admin_login')  # ✅ FIXED

return wrapper
```

# ================= LOGIN =================

def login_view(request):
if _is_backend_admin(request.user) or _get_admin_account(request):
return redirect('admin_portal_users')

```
if request.method == 'POST':
    username = (request.POST.get('username') or '').strip()
    password = request.POST.get('password') or ''

    try:
        admin_account = AdminAccount.objects.get(
            username=username,
            is_active=True
        )

        if admin_account.check_password(password):
            request.session[ADMIN_SESSION_KEY] = admin_account.id
            return redirect('admin_portal_users')

    except Exception:
        pass  # ❌ prevent crash

    messages.error(request, 'Invalid username or password.')

return render(request, 'admin_portal/login.html')
```

# ================= REGISTER =================

def register_view(request):
messages.info(request, 'Backend account creation is disabled.')
return redirect('admin_login')

# ================= LOGOUT =================

def logout_view(request):
try:
request.session.pop(ADMIN_SESSION_KEY, None)
except Exception:
pass

```
return redirect('admin_login')
```

# ================= USERS PAGE =================

@admin_portal_required
def users_view(request):
selected_user_id = request.GET.get('user_id')
query = (request.GET.get('q') or '').strip()

```
users = User.objects.annotate(
    project_count=Count('managed_projects', distinct=True)
).order_by('username')

if query:
    users = users.filter(
        Q(username__icontains=query) |
        Q(first_name__icontains=query) |
        Q(last_name__icontains=query) |
        Q(email__icontains=query)
    )

total_users = users.count()

role_counts = {
    'admin': users.filter(role='admin').count(),
    'project_manager': users.filter(role='project_manager').count(),
    'accountant': users.filter(role='accountant').count(),
}

assigned_project_total = sum(user.project_count for user in users)

selected_user = None
selected_user_projects = []

# ✅ FIX: always fetch from ALL users (not filtered queryset)
if selected_user_id:
    try:
        selected_user = User.objects.get(pk=selected_user_id)

        selected_user_projects = Project.objects.filter(
            manager=selected_user
        ).order_by('name')

    except User.DoesNotExist:
        selected_user = None

return render(request, 'admin_portal/users.html', {
    'admin_account': getattr(request, 'admin_account', None),
    'backend_admin_user': getattr(request, 'backend_admin_user', None),
    'users': users,
    'total_users': total_users,
    'query': query,
    'role_counts': role_counts,
    'assigned_project_total': assigned_project_total,
    'selected_user': selected_user,
    'selected_user_projects': selected_user_projects,
})
```
