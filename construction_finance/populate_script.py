import os
import django
from datetime import date, timedelta
import random

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'construction_finance.settings')
django.setup()

from accounts.models import User
from projects.models import Project, Budget
from finance.models import Expense, Contractor, Payment

def populate():
    # Create Superuser
    if not User.objects.filter(username='admin').exists():
        User.objects.create_superuser('admin', 'admin@example.com', 'admin')
        print("Superuser created")

    # Projects
    projects_data = [
        {'name': 'Downtown Office Complex', 'client': 'Metro Corp', 'budget': 5000000},
        {'name': 'Highway Bridge', 'client': 'City Dept', 'budget': 12000000},
        {'name': 'Riverside Apartments', 'client': 'Green Living', 'budget': 3500000},
    ]

    projs = []
    for pd in projects_data:
        p, created = Project.objects.get_or_create(
            name=pd['name'],
            defaults={
                'client_name': pd['client'],
                'start_date': date(2023, 1, 1),
                'end_date': date(2024, 12, 31),
                'status': 'in_progress'
            }
        )
        projs.append(p)
        
        # Budget
        if not hasattr(p, 'budget'):
            Budget.objects.create(
                project=p,
                material_cost=pd['budget'] * 0.4,
                labour_cost=pd['budget'] * 0.3,
                equipment_cost=pd['budget'] * 0.2,
                miscellaneous_cost=pd['budget'] * 0.1
            )
        print(f"Project {p.name} ready")

    # Contractors
    contractors = []
    for name in ['BuildRight Inc', 'Heavy Machines Co', 'Elite Electricians']:
        c, created = Contractor.objects.get_or_create(
            name=name,
            defaults={'contact_details': '123-456-7890', 'specialty': 'General'}
        )
        contractors.append(c)

    # Expenses
    categories = ['Material', 'Labour', 'Equipment', 'Transport', 'Misc']
    for i in range(20):
        Expense.objects.create(
            project=random.choice(projs),
            category=random.choice(categories),
            amount=random.randint(1000, 50000),
            date=date.today() - timedelta(days=random.randint(0, 180)),
            description=f"Expense #{i+1}"
        )
    print("Expenses populated")

    # Payments
    for i in range(5):
        Payment.objects.create(
            project=random.choice(projs),
            contractor=random.choice(contractors),
            amount=random.randint(5000, 20000),
            date=date.today() - timedelta(days=random.randint(0, 60)),
            status=random.choice(['Paid', 'Pending'])
        )
    print("Payments populated")

if __name__ == '__main__':
    populate()
