# django rest framework package
from rest_framework import serializers
from .models import Course, Assignment, User, Enrollment
from django.utils import timezone


# like a translator for DB and the frontend JSON
class CourseSerializer(serializers.ModelSerializer):

    lecturer = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role='lecturer'),
        required=False
    )

    # Returns the lecturer's username instead of only their ID
    lecturer_name = serializers.CharField(
        source='lecturer.username',
        read_only=True
    )

    # your configuration is based on the Course model
    class Meta:
        model = Course
        # telling serializer which fields should be included
        # cuz we may not want all the fields inside of the model exposed through our API
        fields = ['id', 'title', 'code', 'lecturer', 'lecturer_name']

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")

        if request and request.user.role != "admin":
            fields["lecturer"].read_only = True

        return fields

    # runs during serializer validation
    def validate(self, attrs):
        # get the current request
        request = self.context.get("request")

        # checking if an admin made the request
        if request and request.user.role == "admin":

            # use the submitted lecturer or the existing lecturer during a PATCH
            lecturer = attrs.get("lecturer", getattr(self.instance, "lecturer", None))

            if not lecturer:
                raise serializers.ValidationError({
                    "lecturer": "Admins must assign a Lecturer"
                })

        # return validated data when everything is acceptable
        return attrs


# like a translator for DB and the frontend JSON
# got built-in validation
class AssignmentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Assignment
        fields = ['id', 'title', 'course', 'due_date']

    # validate_ automatically selects this method when validating the due date
    def validate_due_date(self, value):
        if value is not None and value < timezone.now():
            raise serializers.ValidationError("Due date cannot be in the past")

        # indication that the current date can be used
        return value


# serializer for enrollments
class EnrollmentSerializer(serializers.ModelSerializer):

    # Return course details instead of only the course ID.
    course = CourseSerializer(read_only=True)

    student_username = serializers.CharField(
        source='student.username',
        read_only=True
    )

    class Meta:
        model = Enrollment
        fields = [
            'id',
            'student',
            'student_username',
            'course',
            'status',
            'reviewed_by',
            'reviewed_at',
            'created_at',
        ]

        # Enrollment changes must happen through dedicated API actions.
        read_only_fields = fields


# create a way for the frontend to receive the information it needs without sensitive data
class CurrentUserSerializer(serializers.ModelSerializer):

    class Meta:
        model = User
        fields = ['id', 'username', 'role']
