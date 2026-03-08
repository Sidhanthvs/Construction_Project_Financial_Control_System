
import os
import django
from django.conf import settings

# Set up Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'construction_finance.settings')
django.setup()

from django.contrib.auth import get_user_model

User = get_user_model()

try:
    superusers = User.objects.filter(is_superuser=True)
    if superusers.exists():
        print(f"Found {superusers.count()} superuser(s):")
        for user in superusers:
            print(f"- Username: {user.username}, Email: {user.email}")
    else:
        print("No superusers found.")
except Exception as e:
    print(f"Error checking for superusers: {e}")
