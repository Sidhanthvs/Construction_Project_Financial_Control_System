from django import forms
from django.contrib.auth.forms import UserCreationForm
from .models import User

PUBLIC_ROLE_CHOICES = tuple(
    choice for choice in User.ROLE_CHOICES if choice[0] != 'admin'
)


class RegistrationForm(UserCreationForm):
    first_name = forms.CharField(max_length=30, required=True)
    last_name = forms.CharField(max_length=30, required=True)
    email = forms.EmailField(required=True)
    role = forms.ChoiceField(
        choices=PUBLIC_ROLE_CHOICES,
        initial='project_manager',
        widget=forms.Select(attrs={'class': 'form-select', 'id': 'id_role'})
    )

    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'username', 'email', 'role', 'password1', 'password2']

    def save(self, commit=True):
        user = super().save(commit=False)
        user.email = self.cleaned_data['email']
        user.first_name = self.cleaned_data['first_name']
        user.last_name = self.cleaned_data['last_name']
        user.role = self.cleaned_data['role']
        user.is_staff = False
        if commit:
            user.save()
        return user
