#!/usr/bin/env python
import os
import sys
import django

# Add the construction_finance directory to the path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'construction_finance'))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'construction_finance.settings')
django.setup()

from projects.models import Project, Budget
from finance.models import Expense, Payment
from accounts.models import User

print("=" * 50)
print("DATABASE CHECK")
print("=" * 50)

# Check projects
projects = Project.objects.all()
print(f"\nProjects in database: {projects.count()}")
for p in projects:
    print(f"  - {p.name}")
    print(f"    Budget: {p.total_budget}")
    print(f"    Manager: {p.manager}")
    if hasattr(p, 'budget'):
        print(f"    Material: {p.budget.material_cost}")
        print(f"    Labour: {p.budget.labour_cost}")

# Check budgets
budgets = Budget.objects.all()
print(f"\nBudgets in database: {budgets.count()}")

# Check expenses
expenses = Expense.objects.all()
print(f"\nExpenses in database: {expenses.count()}")
for e in expenses[:3]:
    print(f"  - Project: {e.project.name}, Amount: {e.amount}, Category: {e.category}")

# Check payments
payments = Payment.objects.all()
print(f"\nPayments in database: {payments.count()}")

# Check users
users = User.objects.all()
print(f"\nUsers in database: {users.count()}")
for u in users:
    print(f"  - {u.username} (is_staff: {u.is_staff}, is_superuser: {u.is_superuser})")

# Simulate dashboard calculations
print("\n" + "=" * 50)
print("DASHBOARD CALCULATIONS")
print("=" * 50)

from django.db.models import Sum

all_projects = Project.objects.all()
total_budget = sum((project.total_budget or 0) for project in all_projects)
total_spent = Expense.objects.filter(project__in=all_projects).aggregate(total=Sum('amount'))['total'] or 0
remaining_budget = total_budget - total_spent
pending_payments = Payment.objects.filter(project__in=all_projects, status='Pending').count()

print(f"\nTotal Budget: {total_budget}")
print(f"Total Spent: {total_spent}")
print(f"Remaining Budget: {remaining_budget}")
print(f"Pending Payments: {pending_payments}")
