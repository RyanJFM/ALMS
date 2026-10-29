# django rest framework package
from rest_framework import serializers
from .models import Course, Assignment, User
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
