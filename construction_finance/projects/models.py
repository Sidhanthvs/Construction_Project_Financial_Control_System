from django.db import models
from django.utils import timezone

class Project(models.Model):
    STATUS_CHOICES = (
        ('planning', 'Planning'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('on_hold', 'On Hold'),
    )

    STAGE_CHOICES = (
        ('Planning', 'Planning'),
        ('Foundation', 'Foundation'),
        ('Structure', 'Structure'),
        ('Roofing', 'Roofing'),
        ('Finishing', 'Finishing'),
        ('Completed', 'Completed'),
    )

    name = models.CharField(max_length=200)
    client_name = models.CharField(max_length=200)
    start_date = models.DateField(default=timezone.now)
    end_date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='planning')
    stage = models.CharField(max_length=50, choices=STAGE_CHOICES, default='Planning')
    progress_percentage = models.IntegerField(default=0)
    location = models.CharField(max_length=100, blank=True, null=True)
    area = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    estimated_cost = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    smart_predicted_cost = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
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

class EstimationLog(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='estimations', null=True, blank=True)
    input_parameters = models.JSONField(default=dict)
    rule_based_result = models.DecimalField(max_digits=15, decimal_places=2)
    ml_result = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Estimation Log {self.id} at {self.timestamp}"

class ProjectStageHistory(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='stage_history')
    stage = models.CharField(max_length=50)
    updated_at = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"{self.project.name} moved to {self.stage} on {self.updated_at.date()}"

class ProjectDocument(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='documents')
    title = models.CharField(max_length=255)
    file = models.FileField(upload_to='project_documents/')
    uploaded_at = models.DateTimeField(auto_now_add=True)
    document_type = models.CharField(max_length=50, choices=(
        ('blueprint', 'Blueprint'),
        ('contract', 'Contract'),
        ('bill', 'Bill/Invoice'),
        ('other', 'Other')
    ), default='other')

    def __str__(self):
        return f"{self.title} for {self.project.name}"
