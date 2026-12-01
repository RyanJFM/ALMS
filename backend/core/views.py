from rest_framework import viewsets, status

from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied, ValidationError
from .permissions import IsLecturerOrAdmin, CanManageEnrollments

from .models import Course, Assignment, Enrollment, User
from .serializers import CourseSerializer, AssignmentSerializer, EnrollmentSerializer

from rest_framework.views import APIView
from rest_framework.response import Response
from .serializers import CurrentUserSerializer

from rest_framework.decorators import action

from django.shortcuts import get_object_or_404

from django.utils import timezone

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
            return Course.objects.all()

        # lecturers can only see the courses they are assigned to
        elif user.role == "lecturer":
            return Course.objects.filter(lecturer=user)

            
        # students can only see their own enrollments
        return Course.objects.filter(
            enrollments__student=user,
            enrollments__status=Enrollment.Status.APPROVED
        ).distinct()

    def perform_create(self, serializer):
        user = self.request.user

        if user.role == "admin":
            serializer.save()

        else:
            serializer.save(lecturer=user)

class EnrollmentViewSet(viewsets.ModelViewSet):

    serializer_class = EnrollmentSerializer
    permission_classes = [IsAuthenticated, CanManageEnrollments]

    def get_queryset(self):
        user = self.request.user

        # Admins can see all enrollments.
        if user.role == "admin":
            return Enrollment.objects.all()

        # Lecturers can see enrollments for their own courses.
        elif user.role == "lecturer":
            return Enrollment.objects.filter(course__lecturer=user)

        # Students can see their own enrollments.
        elif user.role == "student":
            return Enrollment.objects.filter(student=user)

        return Enrollment.objects.none()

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

        if student.role != "student":
            raise ValidationError(
                "The selected user is not a student."
            )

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

        return Response(
            self.get_serializer(enrollment).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )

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
            return Assignment.objects.all()

        # for lecturers only return assignments of the courses they teach
        elif user.role == "lecturer":
            return Assignment.objects.filter(
                course__lecturer=user
            )

        # for students only send from courses they are enrolled in
        elif user.role == "student":
            return Assignment.objects.filter(
                course__enrollments__student=user,
                course__enrollments__status=Enrollment.Status.APPROVED
            ).distinct()

        return Assignment.objects.none()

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

        serializer.save()

    # an lectuerer must not be able to update the courses owner to another lecturer
    def perform_update(self, serializer):
        # get the current user
        user = self.request.user

        if user.role == "lecturer":
            # use the submitted course or keep the current course if unchanged
            course = serializer.validated_data.get("course", serializer.instance.course)

            if course.lecturer != user:
                raise PermissionDenied("You can only assign work to your own courses.")
            
        serializer.save()

class CurrentUserView(APIView):
    # checks if the request has a valid authentication token
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # converts authenticated user into JSON
        serializer = CurrentUserSerializer(request.user)
        return Response(serializer.data)