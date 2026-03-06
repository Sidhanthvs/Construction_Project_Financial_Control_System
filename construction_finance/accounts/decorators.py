from django.contrib.auth.decorators import user_passes_test
from django.core.exceptions import PermissionDenied
from django.contrib.auth.mixins import UserPassesTestMixin

def role_required(allowed_roles=[]):
    def decorator(view_func):
        def _wrapped_view(request, *args, **kwargs):
            if request.user.role in allowed_roles or request.user.is_admin():
                return view_func(request, *args, **kwargs)
            else:
                raise PermissionDenied
        return _wrapped_view
    return decorator

# Specific Role Decorators
def manager_required(view_func):
    return user_passes_test(lambda u: u.is_authenticated and (u.is_project_manager() or u.is_admin()), login_url='/accounts/login/')(view_func)

def accountant_required(view_func):
    return user_passes_test(lambda u: u.is_authenticated and (u.is_accountant() or u.is_admin()), login_url='/accounts/login/')(view_func)

def engineer_required(view_func):
    return user_passes_test(lambda u: u.is_authenticated and (u.is_engineer() or u.is_admin()), login_url='/accounts/login/')(view_func)

# Mixins for Class-Based Views
class ManagerRequiredMixin(UserPassesTestMixin):
    def test_func(self):
        return self.request.user.is_authenticated and (self.request.user.is_project_manager() or self.request.user.is_admin())

class AccountantRequiredMixin(UserPassesTestMixin):
    def test_func(self):
        return self.request.user.is_authenticated and (self.request.user.is_accountant() or self.request.user.is_admin())

class EngineerRequiredMixin(UserPassesTestMixin):
    def test_func(self):
        return self.request.user.is_authenticated and (self.request.user.is_engineer() or self.request.user.is_project_manager() or self.request.user.is_admin())
