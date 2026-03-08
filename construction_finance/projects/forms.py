from django import forms
from .models import Project, Budget


class ProjectForm(forms.ModelForm):
    class Meta:
        model = Project
        fields = ['name', 'client_name', 'start_date', 'end_date', 'status', 'manager']
        widgets = {
            'name': forms.TextInput(attrs={'class': 'form-control', 'id': 'id_name'}),
            'client_name': forms.TextInput(attrs={'class': 'form-control', 'id': 'id_client_name'}),
            'start_date': forms.DateInput(attrs={'class': 'form-control', 'type': 'date', 'id': 'id_start_date'}),
            'end_date': forms.DateInput(attrs={'class': 'form-control', 'type': 'date', 'id': 'id_end_date'}),
            'status': forms.Select(attrs={'class': 'form-select', 'id': 'id_status'}),
            'manager': forms.Select(attrs={'class': 'form-select', 'id': 'id_manager'}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        manager_field = self.fields.get('manager')
        if manager_field:
            manager_field.queryset = manager_field.queryset.order_by('username')
            manager_field.empty_label = 'Unassigned'


class BudgetForm(forms.ModelForm):
    class Meta:
        model = Budget
        fields = ['material_cost', 'labour_cost', 'equipment_cost', 'miscellaneous_cost']
        widgets = {
            'material_cost': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01', 'min': '0', 'placeholder': '0.00'}),
            'labour_cost': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01', 'min': '0', 'placeholder': '0.00'}),
            'equipment_cost': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01', 'min': '0', 'placeholder': '0.00'}),
            'miscellaneous_cost': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01', 'min': '0', 'placeholder': '0.00'}),
        }
        labels = {
            'material_cost': 'Material Cost (₹)',
            'labour_cost': 'Labour Cost (₹)',
            'equipment_cost': 'Equipment Cost (₹)',
            'miscellaneous_cost': 'Miscellaneous Cost (₹)',
        }
