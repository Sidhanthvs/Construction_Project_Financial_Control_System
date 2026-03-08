from django.db import models
from django.conf import settings
from django.utils import timezone

class Project(models.Model):
    STATUS_CHOICES = (
        ('planning', 'Planning'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('on_hold', 'On Hold'),
    )

    name = models.CharField(max_length=200)
    client_name = models.CharField(max_length=200)
    start_date = models.DateField(default=timezone.now)
    end_date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='planning')
    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='managed_projects',
        null=True,
        blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name

    @property
    def total_budget(self):
        if hasattr(self, 'budget'):
            return self.budget.total_allocated
        return 0

class Budget(models.Model):
    project = models.OneToOneField(Project, on_delete=models.CASCADE, related_name='budget')
    material_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    labour_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    equipment_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    miscellaneous_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    @property
    def total_allocated(self):
        return (
            self.material_cost +
            self.labour_cost +
            self.equipment_cost +
            self.miscellaneous_cost
        )

    def __str__(self):
        return f"Budget for {self.project.name}"
