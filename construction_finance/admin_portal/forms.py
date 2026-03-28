from django import forms

from accounts.models import User


FRONTEND_USER_ROLE_CHOICES = tuple(
    choice for choice in User.ROLE_CHOICES if choice[0] != 'admin'
)


class AdminPortalUserForm(forms.ModelForm):
    role = forms.ChoiceField(choices=FRONTEND_USER_ROLE_CHOICES)

    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'username', 'email', 'role', 'is_active']

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        for field_name, field in self.fields.items():
            if isinstance(field.widget, forms.CheckboxInput):
                field.widget.attrs.update({'class': 'form-check-input'})
            else:
                field.widget.attrs.update({'class': 'form-control'})

        self.fields['role'].widget.attrs.update({'class': 'form-select'})
        self.fields['first_name'].required = True
        self.fields['last_name'].required = True
        self.fields['email'].required = True

    def clean_role(self):
        role = self.cleaned_data['role']
        if role == 'admin':
            raise forms.ValidationError('Backend admin accounts are managed from the backend login system.')
        return role
