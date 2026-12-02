from getpass import getpass

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.validators import validate_email
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction


class Command(BaseCommand):
    help = "Create an ALMS administrator account with an interactively entered password."

    def handle(self, *args, **options):
        User = get_user_model()
        username = input("Username: ").strip()
        if not username:
            raise CommandError("Username is required.")
        if User.objects.filter(username__iexact=username).exists():
            raise CommandError("That username is already in use.")

        email = input("Email address: ").strip()
        if email:
            try:
                validate_email(email)
            except Exception as error:
                raise CommandError(str(error)) from error
        first_name = input("First name (optional): ").strip()
        last_name = input("Last name (optional): ").strip()
        password = getpass("Password: ")
        confirmation = getpass("Confirm password: ")
        if password != confirmation:
            raise CommandError("The passwords do not match.")

        user = User(
            username=username,
            email=email,
            first_name=first_name,
            last_name=last_name,
            role=User.Role.ADMIN,
            is_staff=True,
            is_superuser=True,
            is_active=True,
        )
        try:
            validate_password(password, user=user)
            with transaction.atomic():
                user.set_password(password)
                user.save()
        except Exception as error:
            raise CommandError(str(error)) from error

        self.stdout.write(self.style.SUCCESS(f"Administrator account '{username}' created."))
