from django.contrib import admin

from .models import Budget, Project


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ('name', 'client_name', 'manager', 'status', 'start_date', 'end_date')
    list_filter = ('status', 'manager')
    search_fields = ('name', 'client_name', 'manager__username', 'manager__first_name', 'manager__last_name')


@admin.register(Budget)
class BudgetAdmin(admin.ModelAdmin):
    list_display = ('project', 'material_cost', 'labour_cost', 'equipment_cost', 'miscellaneous_cost')
    search_fields = ('project__name',)
