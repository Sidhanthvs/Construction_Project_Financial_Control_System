from django.shortcuts import render, redirect, get_object_or_404
from django.urls import reverse_lazy
from django.views.generic import ListView, CreateView, UpdateView, DeleteView
from django.contrib.auth.mixins import LoginRequiredMixin
from .models import Material

class MaterialListView(LoginRequiredMixin, ListView):
    model = Material
    template_name = 'materials/material_list.html'
    context_object_name = 'materials'
    ordering = ['name']

class MaterialCreateView(LoginRequiredMixin, CreateView):
    model = Material
    fields = ['name', 'current_price', 'supplier']
    template_name = 'materials/material_form.html'
    success_url = reverse_lazy('material_list')

class MaterialUpdateView(LoginRequiredMixin, UpdateView):
    model = Material
    fields = ['name', 'current_price', 'supplier']
    template_name = 'materials/material_form.html'
    success_url = reverse_lazy('material_list')

    def form_valid(self, form):
        from decimal import Decimal
        # Trigger risk alert if price surges by more than 15%
        old_price = Material.objects.get(pk=self.object.pk).current_price
        new_price = form.cleaned_data.get('current_price')
        if old_price and new_price > (old_price * Decimal('1.15')):
            from finance.models import RiskAlert
            from projects.models import Project
            active_projects = Project.objects.filter(status='in_progress')
            for proj in active_projects:
                RiskAlert.objects.create(
                    project=proj,
                    message=f"Material Alert: {self.object.name} price surged from Rs.{old_price} to Rs.{new_price}.",
                    severity='medium'
                )
        return super().form_valid(form)

class MaterialDeleteView(LoginRequiredMixin, DeleteView):
    model = Material
    template_name = 'materials/material_confirm_delete.html'
    success_url = reverse_lazy('material_list')
