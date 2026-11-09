from rest_framework import viewsets

from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from .permissions import IsLecturerOrAdmin, CanManageEnrollments

from .models import Course, Assignment, Enrollment
from .serializers import CourseSerializer, AssignmentSerializer, EnrollmentSerializer

from rest_framework.views import APIView
from rest_framework.response import Response
from .serializers import CurrentUserSerializer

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
            return Course.objects.filter(lecturer=user)

            
        # students can only see their own enrollments
        return Course.objects.filter(
            enrollments__student=user
        ).distinct()

    def perform_create(self, serializer):
        user = self.request.user

        if user.role == "admin":
            serializer.save()

        else:
            serializer.save(lecturer=user)

class EnrollmentViewSet(viewsets.ModelViewSet):
    # setting the serializer class
    serializer_class = EnrollmentSerializer
    # setting the permissons
    permission_classes = [IsAuthenticated, CanManageEnrollments]

    def get_queryset(self):
        # get the request making user
        user = self.request.user

        # Admins can see all enrollments
        if user.role == "admin":
            return Enrollment.objects.all()

        # Lecturers can see enrollments for their own courses
        elif user.role == "lecturer":
            return Enrollment.objects.filter(course__lecturer=user)

        # students can see their own enrollments
        elif user.role == "student":
            return Enrollment.objects.filter(student=user)

        # if none of the above return none
        return Enrollment.objects.none()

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
                course__enrollments__student=user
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