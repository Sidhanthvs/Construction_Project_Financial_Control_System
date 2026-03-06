from django.db import models
from projects.models import Project

class Contractor(models.Model):
    name = models.CharField(max_length=200)
    contact_details = models.TextField()
    specialty = models.CharField(max_length=100)
    
    def __str__(self):
        return self.name

class Expense(models.Model):
    CATEGORY_CHOICES = (
        ('Material', 'Material'),
        ('Labour', 'Labour'),
        ('Equipment', 'Equipment'),
        ('Transport', 'Transport'),
        ('Misc', 'Miscellaneous'),
    )

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='expenses')
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    date = models.DateField()
    description = models.TextField(blank=True)
    receipt = models.FileField(upload_to='receipts/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.category} - {self.amount}"

class Payment(models.Model):
    STATUS_CHOICES = (
        ('Paid', 'Paid'),
        ('Pending', 'Pending'),
    )

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='payments')
    contractor = models.ForeignKey(Contractor, on_delete=models.CASCADE, related_name='payments')
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    date = models.DateField()
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='Pending')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Payment to {self.contractor.name} - {self.amount}"

class RiskAlert(models.Model):
    SEVERITY_CHOICES = (
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
    )

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='risk_alerts', null=True, blank=True)
    message = models.CharField(max_length=255)
    severity = models.CharField(max_length=10, choices=SEVERITY_CHOICES, default='medium')
    is_resolved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"[{self.severity.upper()}] {self.message}"
