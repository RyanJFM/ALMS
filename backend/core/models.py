from django.db import models
from django.contrib.auth.models import AbstractUser
from django.conf import settings
from django.utils import timezone
from pathlib import Path

# Create your models here.

# User model
class User(AbstractUser):
    class Role(models.TextChoices):
        STUDENT = 'student', 'Student'
        LECTURER = 'lecturer', 'Lecturer'
        ADMIN = 'admin', 'Administrator'

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.STUDENT
    )

    def __str__(self):
        return f"{self.username} ({self.role})"

# Course model
class Course(models.Model):
    # the id is automatically created as a primary key
    title = models.CharField(max_length=255)
    code = models.CharField(max_length=50)
    lecturer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="taught_courses",
        limit_choices_to={"role": "lecturer"},
        )

    # string representation
    def __str__(self):
        return f"{self.title} : {self.code}"

# Assignment model
class Assignment(models.Model):
    title = models.CharField(max_length=255)
    # if a course is deleted the related assignment gets deleted too
    course = models.ForeignKey(
        Course,
        on_delete=models.CASCADE,
        related_name="assignments"
    )
    # due date
    due_date = models.DateTimeField(
        null=True,
        blank=True
    )
    max_mark = models.DecimalField(max_digits=7, decimal_places=2, default=100)
    allow_late_submissions = models.BooleanField(default=True)
    max_attempts = models.PositiveSmallIntegerField(default=5)

    # string representation
    def __str__(self):
        return (
            f"{self.title} : {self.course.title}"
            f"({self.course.code})- Due : {self.due_date}"
        )


def submission_upload_path(instance, filename):
    extension = Path(filename).suffix.lower()
    return f"assignment_submissions/{instance.assignment_id}/{instance.student_id}/{timezone.now():%Y/%m}/{timezone.now().timestamp():.0f}{extension}"


class AssignmentSubmission(models.Model):
    class Status(models.TextChoices):
        SUBMITTED = "submitted", "Submitted"
        GRADED = "graded", "Graded"

    assignment = models.ForeignKey(
        Assignment, on_delete=models.CASCADE, related_name="submissions"
    )
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name="assignment_submissions",
    )
    file = models.FileField(upload_to=submission_upload_path)
    submitted_at = models.DateTimeField(default=timezone.now)
    attempt_count = models.PositiveSmallIntegerField(default=1)
    mark = models.DecimalField(max_digits=7, decimal_places=2, null=True, blank=True)
    feedback = models.TextField(blank=True)
    graded_at = models.DateTimeField(null=True, blank=True)
    graded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name="graded_submissions",
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["assignment", "student"],
                name="unique_assignment_student_submission",
            )
        ]
        ordering = ["-submitted_at"]

    @property
    def status(self):
        return self.Status.GRADED if self.mark is not None else self.Status.SUBMITTED

    @property
    def is_late(self):
        return bool(self.assignment.due_date and self.submitted_at > self.assignment.due_date)

    def __str__(self):
        return f"{self.assignment.title} - {self.student.username}"

# Enrollment
class Enrollment(models.Model):

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["student", "course"],
                name="unique_student_course_enrollment",
            )
        ]

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="enrollments",
    )

    course = models.ForeignKey(
        Course,
        on_delete=models.CASCADE,
        related_name="enrollments",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,  # Temporary migration-safe default
    )

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_enrollments",
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.student.username} - {self.course.code} ({self.status})"


class AdminActivity(models.Model):
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="admin_activities",
    )
    action = models.CharField(max_length=80)
    object_type = models.CharField(max_length=40)
    object_id = models.CharField(max_length=64, blank=True)
    description = models.CharField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.action} {self.object_type} {self.object_id}".strip()
