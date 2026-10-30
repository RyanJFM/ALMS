from rest_framework import viewsets

from rest_framework.permissions import IsAuthenticated
from .permissions import IsLecturerOrAdmin, CanManageEnrollments

from .models import Course, Enrollment
from .serializers import CourseSerializer, EnrollmentSerializer

class CourseViewSet(viewsets.ModelViewSet):
    serializer_class = CourseSerializer
    permission_classes = [IsAuthenticated, IsLecturerOrAdmin]

    def get_queryset(self):

        user = self.request.user

        # Admins can see all courses
        if user.role == "admin":
            return Course.objects.all()

        # lecturers can only see the courses they are assigned to
        elif user.role == "lecturer":
            return Course.objects.filter(
                course__lecturer=user
            )
        # students can only see their own enrollments
        elif user.role == "student":
            return Enrollment.objects.filter(
                student=user
            )

        return Enrollment.objects.none()

    def perform_create(self, serializer):
        user = self.request.user

        if user.role == "admin":
            serializer.save()

        else:
            serializer.save(lecturer=user)
