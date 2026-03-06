from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    ROLE_CHOICES = (
        ('admin', 'Admin'),
        ('project_manager', 'Project Manager'),
        ('accountant', 'Accountant'),
        ('engineer', 'Engineer'),
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='project_manager')

    def is_admin(self):
        return self.role == 'admin'

    def is_project_manager(self):
        return self.role == 'project_manager'

    def is_accountant(self):
        return self.role == 'accountant'

    def is_engineer(self):
        return self.role == 'engineer'
