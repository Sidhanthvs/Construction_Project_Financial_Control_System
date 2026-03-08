from django.core.management.base import BaseCommand, CommandError

from admin_portal.models import AdminAccount


class Command(BaseCommand):
    help = 'Create or update an admin portal account in admin_db'

    def add_arguments(self, parser):
        parser.add_argument('--username', required=True)
        parser.add_argument('--password', required=True)
        parser.add_argument('--display-name', default='')

    def handle(self, *args, **options):
        username = options['username'].strip()
        password = options['password']
        display_name = options['display_name'].strip()

        if not username:
            raise CommandError('Username cannot be blank.')
        if not password:
            raise CommandError('Password cannot be blank.')

        account, _created = AdminAccount.objects.get_or_create(username=username)
        account.display_name = display_name
        account.is_active = True
        account.set_password(password)
        account.save()

        self.stdout.write(
            self.style.SUCCESS(f"Admin portal account ready: {account.username}")
        )
