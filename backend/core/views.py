from rest_framework import viewsets

from rest_framework.permissions import IsAuthenticated
from .permissions import IsLecturerOrAdmin

from .models import Course
from .serializers import CourseSerializer

class CourseViewSet(viewsets.ModelViewSet):
    serializer_class = CourseSerializer
    permission_classes = [IsAuthenticated, IsLecturerOrAdmin]

    def get_queryset(self):

        user = self.request.user

        if user.role == "admin":
            return Course.objects.all()

        elif user.role == "lecturer":
            return Course.objects.filter(lecturer=user)

        return Course.objects.filter(
            enrollments__student=user
        ).distinct()

    def perform_create(self, serializer):
        user = self.request.user

        if user.role == "admin":
            serializer.save()

        else:
            serializer.save(lecturer=user)
