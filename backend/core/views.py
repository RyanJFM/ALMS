from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied, ValidationError
from .permissions import IsLecturerOrAdmin, CanManageEnrollments, IsAdminRole

from .models import Course, Assignment, Enrollment, User, AssignmentSubmission, AdminActivity
from .serializers import (
    CourseSerializer, AssignmentSerializer, EnrollmentSerializer,
    AssignmentSubmissionSerializer, GradeSerializer, AdminUserSerializer,
    AdminActivitySerializer,
)

from rest_framework.views import APIView
from rest_framework.response import Response
from .serializers import CurrentUserSerializer

from django.shortcuts import get_object_or_404

from django.utils import timezone
from django.http import FileResponse
from django.core.files.storage import default_storage
from django.utils.text import get_valid_filename
from django.db.models import Q, Avg


def record_activity(actor, action, object_type, obj=None, description=""):
    AdminActivity.objects.create(
        actor=actor if getattr(actor, "is_authenticated", False) else None,
        action=action,
        object_type=object_type,
        object_id=str(obj.pk) if obj is not None and getattr(obj, "pk", None) else "",
        description=description[:500],
    )


class AdminDashboardView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        recent_enrollments = Enrollment.objects.select_related(
            "student", "course", "course__lecturer", "reviewed_by"
        ).order_by("-created_at")[:8]
        submissions = AssignmentSubmission.objects.all()
        graded_submissions = submissions.filter(mark__isnull=False)
        return Response({
            "totals": {
                "students": User.objects.filter(role=User.Role.STUDENT).count(),
                "lecturers": User.objects.filter(role=User.Role.LECTURER).count(),
                "courses": Course.objects.count(),
                "assignments": Assignment.objects.count(),
                "enrollments": Enrollment.objects.count(),
                "pending_enrollments": Enrollment.objects.filter(status=Enrollment.Status.PENDING).count(),
                "submissions": submissions.count(),
                "ungraded_submissions": submissions.filter(mark__isnull=True).count(),
            },
            "grading_average": graded_submissions.aggregate(value=Avg("mark"))["value"],
            "recent_activities": AdminActivitySerializer(
                AdminActivity.objects.select_related("actor")[:10], many=True
            ).data,
            "recent_enrollments": EnrollmentSerializer(recent_enrollments, many=True).data,
        })


class AdminUserViewSet(viewsets.ModelViewSet):
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdminRole]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        queryset = User.objects.all().order_by("role", "username")
        role = self.request.query_params.get("role")
        if role in [User.Role.STUDENT, User.Role.LECTURER, User.Role.ADMIN]:
            queryset = queryset.filter(role=role)
        search = self.request.query_params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(username__icontains=search) | Q(email__icontains=search)
                | Q(first_name__icontains=search) | Q(last_name__icontains=search)
            )
        active = self.request.query_params.get("active")
        if active in ["true", "false"]:
            queryset = queryset.filter(is_active=(active == "true"))
        return queryset

    def perform_create(self, serializer):
        user = serializer.save()
        record_activity(self.request.user, "user.created", "user", user,
                        f"Created {user.role} account {user.username}.")

    def _protect_admin_access(self, target, attrs=None):
        attrs = attrs or {}
        if target.pk == self.request.user.pk and attrs.get("is_active") is False:
            raise ValidationError({"detail": "You cannot deactivate your own account."})
        if target.role == User.Role.ADMIN:
            if attrs.get("role") not in (None, User.Role.ADMIN):
                raise ValidationError({"role": "Administrator roles cannot be changed here."})
            deactivating = target.is_active and attrs.get("is_active") is False
            if deactivating and User.objects.filter(role=User.Role.ADMIN, is_active=True).count() <= 1:
                raise ValidationError({"detail": "The last active administrator cannot be deactivated."})

    def perform_update(self, serializer):
        target = serializer.instance
        attrs = serializer.validated_data
        self._protect_admin_access(target, attrs)
        before_active = target.is_active
        user = serializer.save()
        action_name = "user.deactivated" if before_active and not user.is_active else "user.updated"
        record_activity(self.request.user, action_name, "user", user,
                        f"Updated account {user.username}.")

    def perform_destroy(self, instance):
        self._protect_admin_access(instance, {"is_active": False})
        if self.request.query_params.get("permanent") == "true":
            if instance.role == User.Role.ADMIN:
                raise ValidationError({"detail": "Administrator accounts can only be deactivated."})
            has_records = (
                instance.taught_courses.exists()
                or instance.enrollments.exists()
                or instance.assignment_submissions.exists()
                or instance.graded_submissions.exists()
                or instance.reviewed_enrollments.exists()
            )
            if has_records:
                raise ValidationError({"detail": "This account has academic records. Deactivate it to preserve them."})
            record_activity(self.request.user, "user.deleted", "user", instance,
                            f"Permanently deleted account {instance.username}.")
            instance.delete()
            return
        instance.is_active = False
        instance.save(update_fields=["is_active"])
        record_activity(self.request.user, "user.deactivated", "user", instance,
                        f"Deactivated account {instance.username}.")


class AdminActivityViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AdminActivitySerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        queryset = AdminActivity.objects.select_related("actor")
        action_filter = self.request.query_params.get("action")
        object_type = self.request.query_params.get("object_type")
        search = self.request.query_params.get("search", "").strip()
        if action_filter:
            queryset = queryset.filter(action__icontains=action_filter)
        if object_type:
            queryset = queryset.filter(object_type__iexact=object_type)
        if search:
            queryset = queryset.filter(
                Q(description__icontains=search) | Q(actor__username__icontains=search)
                | Q(object_id__icontains=search)
            )
        return queryset

class CourseViewSet(viewsets.ModelViewSet):
    serializer_class = CourseSerializer
    permission_classes = [IsAuthenticated, IsLecturerOrAdmin]

    # STUDENT: Browse all courses available in the catalog.
    @action(
        detail=False,
        methods=["get"],
        permission_classes=[IsAuthenticated],
        url_path="catalog",
    )
    
    def catalog(self, request):
        courses = Course.objects.select_related("lecturer").all().order_by(
            "lecturer__username",
            "code",
        )

        serializer = self.get_serializer(courses, many=True)

        return Response(serializer.data)

    def get_queryset(self):

        user = self.request.user

        # Admins can see all courses
        if user.role == "admin":
            queryset = Course.objects.select_related("lecturer").all()

        # lecturers can only see the courses they are assigned to
        elif user.role == "lecturer":
            queryset = Course.objects.filter(lecturer=user)

            
        # students can only see their own enrollments
        else:
            queryset = Course.objects.filter(
                enrollments__student=user,
                enrollments__status=Enrollment.Status.APPROVED
            ).distinct()
        search = self.request.query_params.get("search", "").strip()
        lecturer = self.request.query_params.get("lecturer")
        if search:
            queryset = queryset.filter(Q(title__icontains=search) | Q(code__icontains=search))
        if user.role == User.Role.ADMIN and lecturer:
            queryset = queryset.filter(lecturer_id=lecturer)
        return queryset

    def perform_create(self, serializer):
        user = self.request.user

        if user.role == "admin":
            course = serializer.save()

        else:
            course = serializer.save(lecturer=user)
        record_activity(user, "course.created", "course", course,
                        f"Created course {course.code} — {course.title}.")

    def perform_update(self, serializer):
        course = serializer.save()
        record_activity(self.request.user, "course.updated", "course", course,
                        f"Updated course {course.code} — {course.title}.")

    def perform_destroy(self, instance):
        record_activity(self.request.user, "course.deleted", "course", instance,
                        f"Deleted course {instance.code} and its related academic records.")
        instance.delete()

class EnrollmentViewSet(viewsets.ModelViewSet):

    serializer_class = EnrollmentSerializer
    permission_classes = [IsAuthenticated, CanManageEnrollments]

    def get_queryset(self):
        user = self.request.user

        # Admins can see all enrollments.
        if user.role == "admin":
            queryset = Enrollment.objects.select_related("student", "course", "course__lecturer", "reviewed_by").all()

        # Lecturers can see enrollments for their own courses.
        elif user.role == "lecturer":
            queryset = Enrollment.objects.filter(course__lecturer=user)

        # Students can see their own enrollments.
        elif user.role == "student":
            queryset = Enrollment.objects.filter(student=user)
        else:
            return Enrollment.objects.none()

        state = self.request.query_params.get("status")
        if state in Enrollment.Status.values:
            queryset = queryset.filter(status=state)
        course_id = self.request.query_params.get("course")
        if course_id:
            queryset = queryset.filter(course_id=course_id)
        search = self.request.query_params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(student__username__icontains=search) | Q(course__title__icontains=search)
                | Q(course__code__icontains=search)
            )
        return queryset.order_by("-created_at")

    # STUDENT: Request to join a course.
    @action(detail=False, methods=["post"])
    def join(self, request):

        course_id = request.data.get("course_id")

        if not course_id:
            raise ValidationError({
                "course_id": "This field is required."
            })

        course = get_object_or_404(Course, id=course_id)

        enrollment, created = Enrollment.objects.get_or_create(
            student=request.user,
            course=course,
        )

        if not created:

            # An approved student is already enrolled.
            if enrollment.status == Enrollment.Status.APPROVED:
                raise ValidationError(
                    "You are already enrolled in this course."
                )

            # A pending request already exists.
            if enrollment.status == Enrollment.Status.PENDING:
                raise ValidationError(
                    "You already have a pending request."
                )

            # Allow rejected students to request again.
            enrollment.status = Enrollment.Status.PENDING
            enrollment.reviewed_by = None
            enrollment.reviewed_at = None
            enrollment.save()

        record_activity(request.user, "enrollment.requested", "enrollment", enrollment,
                        f"Requested enrollment in {course.code}.")

        serializer = self.get_serializer(enrollment)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )

    # LECTURER/ADMIN: Approve a pending request.
    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):

        enrollment = self.get_object()

        if enrollment.status != Enrollment.Status.PENDING:
            raise ValidationError(
                "Only pending requests can be approved."
            )

        enrollment.status = Enrollment.Status.APPROVED
        enrollment.reviewed_by = request.user
        enrollment.reviewed_at = timezone.now()
        enrollment.save()
        record_activity(request.user, "enrollment.approved", "enrollment", enrollment,
                        f"Approved {enrollment.student.username} for {enrollment.course.code}.")

        return Response(self.get_serializer(enrollment).data)

    # LECTURER/ADMIN: Reject a pending request.
    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):

        enrollment = self.get_object()

        if enrollment.status != Enrollment.Status.PENDING:
            raise ValidationError(
                "Only pending requests can be rejected."
            )

        enrollment.status = Enrollment.Status.REJECTED
        enrollment.reviewed_by = request.user
        enrollment.reviewed_at = timezone.now()
        enrollment.save()
        record_activity(request.user, "enrollment.rejected", "enrollment", enrollment,
                        f"Rejected {enrollment.student.username} for {enrollment.course.code}.")

        return Response(self.get_serializer(enrollment).data)

    # LECTURER/ADMIN: Directly enroll a student.
    @action(detail=False, methods=["post"])
    def assign(self, request):

        student_id = request.data.get("student_id")
        course_id = request.data.get("course_id")

        if not student_id or not course_id:
            raise ValidationError({
                "detail": "Both student_id and course_id are required."
            })

        student = get_object_or_404(User, id=student_id)
        course = get_object_or_404(Course, id=course_id)

        if student.role != User.Role.STUDENT:
            raise ValidationError("The selected user is not a student.")
        if not student.is_active:
            raise ValidationError("Choose an active student account.")

        # Lecturers can only assign students to their own courses.
        if request.user.role == "lecturer" and course.lecturer != request.user:
            raise PermissionDenied(
                "You can only assign students to your own courses."
            )

        enrollment, created = Enrollment.objects.get_or_create(
            student=student,
            course=course,
            defaults={
                "status": Enrollment.Status.APPROVED,
                "reviewed_by": request.user,
                "reviewed_at": timezone.now(),
            },
        )

        if not created:

            if enrollment.status == Enrollment.Status.APPROVED:
                raise ValidationError(
                    "This student is already enrolled."
                )

            # Direct assignment approves a pending or rejected record.
            enrollment.status = Enrollment.Status.APPROVED
            enrollment.reviewed_by = request.user
            enrollment.reviewed_at = timezone.now()
            enrollment.save()

        record_activity(request.user, "enrollment.assigned", "enrollment", enrollment,
                        f"Enrolled {student.username} in {course.code}.")

        return Response(
            self.get_serializer(enrollment).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )

    def perform_destroy(self, instance):
        record_activity(self.request.user, "enrollment.cancelled", "enrollment", instance,
                        f"Removed {instance.student.username} from {instance.course.code}.")
        instance.delete()

    @action(detail=True, methods=["post"], permission_classes=[IsAdminRole], url_path="set-status")
    def set_status(self, request, pk=None):
        enrollment = self.get_object()
        new_status = request.data.get("status")
        if new_status not in Enrollment.Status.values:
            raise ValidationError({"status": "Choose pending, approved, or rejected."})
        previous_status = enrollment.status
        enrollment.status = new_status
        enrollment.reviewed_by = request.user
        enrollment.reviewed_at = timezone.now()
        enrollment.save(update_fields=["status", "reviewed_by", "reviewed_at"])
        record_activity(request.user, "enrollment.status_changed", "enrollment", enrollment,
                        f"Changed {enrollment.student.username} in {enrollment.course.code} from {previous_status} to {new_status}.")
        return Response(self.get_serializer(enrollment).data)

class AssignmentViewSet(viewsets.ModelViewSet):
    # use the serializer
    serializer_class = AssignmentSerializer
    # permissions
    permission_classes = [IsAuthenticated, IsLecturerOrAdmin]
    # which courses the user can see and retrive
    def get_queryset(self):
        # get the user in operation
        user = self.request.user

        # if it is an admin return all Assignment objects
        if user.role == "admin":
            queryset = Assignment.objects.select_related("course", "course__lecturer").all()

        # for lecturers only return assignments of the courses they teach
        elif user.role == "lecturer":
            queryset = Assignment.objects.filter(
                course__lecturer=user
            )

        # for students only send from courses they are enrolled in
        elif user.role == "student":
            queryset = Assignment.objects.filter(
                course__enrollments__student=user,
                course__enrollments__status=Enrollment.Status.APPROVED
            ).distinct()
        else:
            return Assignment.objects.none()
        course_id = self.request.query_params.get("course")
        if course_id:
            queryset = queryset.filter(course_id=course_id)
        search = self.request.query_params.get("search", "").strip()
        if search:
            queryset = queryset.filter(Q(title__icontains=search) | Q(course__title__icontains=search) | Q(course__code__icontains=search))
        return queryset

    # which course a lecturer can create an assignment under
    def perform_create(self, serializer):
        # get the requesting user
        user = self.request.user

        # extract the course from serialized data
        if user.role == "lecturer":
            course = serializer.validated_data["course"]
        
        # if the courses lecterure ain't the user what is bro doing here
            if course.lecturer != user:
                raise PermissionDenied(
                    "You can only create assignments for your own courses."
                )

        assignment = serializer.save()
        record_activity(user, "assignment.created", "assignment", assignment,
                        f"Created assignment {assignment.title} for {assignment.course.code}.")

    # an lectuerer must not be able to update the courses owner to another lecturer
    def perform_update(self, serializer):
        # get the current user
        user = self.request.user

        if user.role == "lecturer":
            # use the submitted course or keep the current course if unchanged
            course = serializer.validated_data.get("course", serializer.instance.course)

            if course.lecturer != user:
                raise PermissionDenied("You can only assign work to your own courses.")
            
        assignment = serializer.save()
        record_activity(user, "assignment.updated", "assignment", assignment,
                        f"Updated assignment {assignment.title}.")

    def perform_destroy(self, instance):
        record_activity(self.request.user, "assignment.deleted", "assignment", instance,
                        f"Deleted assignment {instance.title} and its submissions.")
        instance.delete()

    @action(detail=True, methods=["get"], url_path="submissions")
    def submissions(self, request, pk=None):
        assignment = self.get_object()
        if request.user.role == "student":
            raise PermissionDenied("Only the course lecturer can manage submissions.")

        submitted = {
            submission.student_id: submission
            for submission in assignment.submissions.select_related("student")
        }
        enrollments = Enrollment.objects.filter(
            course=assignment.course,
            status=Enrollment.Status.APPROVED,
            student__role=User.Role.STUDENT,
        ).select_related("student").order_by("student__username")

        rows = []
        for enrollment in enrollments:
            submission = submitted.get(enrollment.student_id)
            if submission:
                row = AssignmentSubmissionSerializer(submission, context={"request": request}).data
                row["submitted"] = True
            else:
                row = {
                    "student": enrollment.student_id,
                    "student_username": enrollment.student.username,
                    "submitted": False,
                    "status": "not_submitted",
                    "assignment_title": assignment.title,
                }
            rows.append(row)
        return Response(rows)


class AssignmentSubmissionViewSet(viewsets.ModelViewSet):
    serializer_class = AssignmentSubmissionSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_queryset(self):
        user = self.request.user
        queryset = AssignmentSubmission.objects.select_related(
            "assignment", "assignment__course", "student", "graded_by"
        )
        if user.role == User.Role.ADMIN:
            pass
        elif user.role == User.Role.LECTURER:
            queryset = queryset.filter(assignment__course__lecturer=user)
        elif user.role == User.Role.STUDENT:
            queryset = queryset.filter(
                student=user,
                assignment__course__enrollments__student=user,
                assignment__course__enrollments__status=Enrollment.Status.APPROVED,
            ).distinct()
        else:
            return queryset.none()

        course_id = self.request.query_params.get("course")
        assignment_id = self.request.query_params.get("assignment")
        student_id = self.request.query_params.get("student")
        if course_id:
            queryset = queryset.filter(assignment__course_id=course_id)
        if assignment_id:
            queryset = queryset.filter(assignment_id=assignment_id)
        if student_id and user.role in [User.Role.ADMIN, User.Role.LECTURER]:
            queryset = queryset.filter(student_id=student_id)
        state = self.request.query_params.get("status")
        if state == "graded":
            queryset = queryset.filter(mark__isnull=False)
        elif state == "ungraded":
            queryset = queryset.filter(mark__isnull=True)
        search = self.request.query_params.get("search", "").strip()
        if search and user.role != User.Role.STUDENT:
            queryset = queryset.filter(
                Q(student__username__icontains=search)
                | Q(assignment__title__icontains=search)
                | Q(assignment__course__code__icontains=search)
                | Q(assignment__course__title__icontains=search)
            )
        return queryset

    def create(self, request, *args, **kwargs):
        if request.user.role != User.Role.STUDENT:
            raise PermissionDenied("Only students can submit assignment work.")
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        assignment = serializer.validated_data["assignment"]
        if not Enrollment.objects.filter(
            student=request.user, course=assignment.course,
            status=Enrollment.Status.APPROVED,
        ).exists():
            raise PermissionDenied("Approved course enrollment is required to submit work.")

        now = timezone.now()
        if (assignment.due_date and now > assignment.due_date
                and not assignment.allow_late_submissions):
            raise ValidationError({"detail": "The submission deadline has passed."})

        submission = AssignmentSubmission.objects.filter(
            assignment=assignment, student=request.user
        ).first()
        if submission:
            if submission.mark is not None:
                raise ValidationError({"detail": "A graded submission cannot be replaced."})
            if submission.attempt_count >= assignment.max_attempts:
                raise ValidationError({"detail": "The maximum number of attempts has been reached."})
            old_file_name = submission.file.name
            submission.file = serializer.validated_data["file"]
            submission.submitted_at = now
            submission.attempt_count += 1
            submission.save(update_fields=["file", "submitted_at", "attempt_count"])
            if old_file_name and old_file_name != submission.file.name:
                default_storage.delete(old_file_name)
        else:
            submission = serializer.save(student=request.user, submitted_at=now)

        output = self.get_serializer(submission)
        return Response(output.data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        raise PermissionDenied("Submission records can only be changed through submission or grading actions.")

    def partial_update(self, request, *args, **kwargs):
        raise PermissionDenied("Submission records can only be changed through submission or grading actions.")

    @action(detail=True, methods=["get"])
    def download(self, request, pk=None):
        submission = self.get_object()
        if not submission.file:
            raise ValidationError({"detail": "No submission file is available."})
        try:
            file_handle = submission.file.open("rb")
        except (FileNotFoundError, OSError):
            raise ValidationError({"detail": "The submission file is unavailable."})
        filename = get_valid_filename(submission.file.name.rsplit("/", 1)[-1])
        return FileResponse(file_handle, as_attachment=True, filename=filename)

    @action(detail=True, methods=["patch"], url_path="grade")
    def grade(self, request, pk=None):
        submission = self.get_object()
        if request.user.role != User.Role.LECTURER:
            raise PermissionDenied("Only the lecturer responsible for this course can grade work.")
        serializer = GradeSerializer(submission, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        is_update = submission.mark is not None
        serializer.save(graded_by=request.user, graded_at=timezone.now())
        record_activity(
            request.user,
            "grade.updated" if is_update else "grade.created",
            "submission",
            submission,
            f"{'Updated' if is_update else 'Graded'} {submission.assignment.title} for {submission.student.username}.",
        )
        return Response(self.get_serializer(submission).data)

class CurrentUserView(APIView):
    # checks if the request has a valid authentication token
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # converts authenticated user into JSON
        serializer = CurrentUserSerializer(request.user)
        return Response(serializer.data)
