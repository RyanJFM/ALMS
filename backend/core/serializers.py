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

    # your configuration is based on the Course model
    class Meta:
        model = Course
        # telling serializer which fields should be included
        # cuz we may not want all the fields inside of the model exposed through our API
        fields = ['id', 'title', 'code', 'lecturer']

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")

        if request and request.user.role != "admin":
            fields["lecturer"].read_only = True

        return fields

    # runs during serializer validation
    def validate(self, attrs):
        # attrs contains the validated input data
        request = self.context.get("request")
        # checking if an admin made the request
        if request and request.user.role == "admin":
            # retrives the selected lecturer if one was supplied
            if not attrs.get("lecturer"):
                raise serializers.ValidationError({
                    "lecturer" : "Admins must assign a Lecturer"
                })
        # return validated data when everything is acceptable
        return attrs

# like a translator for DB and the frontend JSON
# got built-in validation
class AssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Assignment
        fields = ['id', 'title', 'course', 'due_date']

    # validate_ automatically selects self as the due date of the validating instance
    # the 'self' here is the serialization instance
    def validate_due_date(self, value):
        if (value is not None) and (value < timezone.now()):
            raise serializers.ValidationError("Due date cannot be in the past")
        # indication that the current date can be used
        return value

# serializer for enrollments 
class EnrollmentSerializer(serializers.ModelSerializer):
    # which fields to accept
    class Meta:
        # which model
        model = Enrollment
        # the fields
        fields = ['id', 'student', 'course', 'created_at']
        # fields we cannot edit
        read_only_fields = ['id', 'created_at']

    def validate(self, attrs):
        # get the request
        request = self.context.get("request")
        # get the user who is going to be assigned
        student = attrs.get("student")
        # take care of PATCH updates + POSTS under courses
        course = attrs.get("course", getattr(self.instance, "course", None))

        # only students can be enrolled
        if student and student.role != "student":
            raise serializers.ValidationError({
                "student": "Only users with the student role can be enrolled."
            })

        # student can only enroll themselves
        # check if the user is a student# django rest framework package
from rest_framework import serializers
from .models import Course, Assignment, User, Enrollment
from django.utils import timezone

# like a translator for DB and the frontend JSON
class CourseSerializer(serializers.ModelSerializer):

    lecturer = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role='lecturer'),
        required=False
    )

    # your configuration is based on the Course model
    class Meta:
        model = Course
        # telling serializer which fields should be included
        # cuz we may not want all the fields inside of the model exposed through our API
        fields = ['id', 'title', 'code', 'lecturer']

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")

        if request and request.user.role != "admin":
            fields["lecturer"].read_only = True

        return fields

    # runs during serializer validation
    def validate(self, attrs):
        # attrs contains the validated input data
        request = self.context.get("request")
        # checking if an admin made the request
        if request and request.user.role == "admin":
            # use the submitted lecturer or the existing lectuerer during a patch
            lecturer = attrs.get("lecturer", getattr(self.instance, "lecturer", None))

            if not lecturer:
                raise serializers.ValidationError({
                    "lecturer":"Admins must assign a lecturer"
                })

        # return validated data when everything is acceptable
        return attrs

# like a translator for DB and the frontend JSON
# got built-in validation
class AssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Assignment
        fields = ['id', 'title', 'course', 'due_date']

    # validate_ automatically selects self as the due date of the validating instance
    # the 'self' here is the serialization instance
    def validate_due_date(self, value):
        if (value is not None) and (value < timezone.now()):
            raise serializers.ValidationError("Due date cannot be in the past")
        # indication that the current date can be used
        return value

# serializer for enrollments 
class EnrollmentSerializer(serializers.ModelSerializer):
    # which fields to accept
    class Meta:
        # which model
        model = Enrollment
        # the fields
        fields = ['id', 'student', 'course', 'created_at']
        # fields we cannot edit
        read_only_fields = ['id', 'created_at']

    def validate(self, attrs):
        # get the request
        request = self.context.get("request")
        # get the user who is going to be assigned
        student = attrs.get("student", getattr(self.instance, "student", None))
        # take care of PATCH updates + POSTS under courses
        course = attrs.get("course", getattr(self.instance, "course", None))

        # only students can be enrolled
        if student and student.role != "student":
            raise serializers.ValidationError({
                "student": "Only users with the student role can be enrolled."
            })

        # student can only enroll themselves
        # check if the user is a student
        if request and request.user.role == "student":
            # check if the student really is who he claims to be
            if student != request.user:
                raise serializers.ValidationError({
                    "student" : "You can only enroll yourself"
                })

        # Lecturers can only manage enrollments in their own courses
        # check if the user is a lecturer
        if request and request.user.role == "lecturer":
            # check if the current user is also the lecture belonging to that couse
            if course and course.lecturer != request.user:
                # if not what is bro doing?
                raise serializers.ValidationError({
                    "course": "You can only manage enrollments in your own courses"
                })

        return attrs

# create a way to make the front end recive the information it needs without sensetive data
class CurrentUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'role']