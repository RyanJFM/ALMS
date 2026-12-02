# django rest framework package
from rest_framework import serializers
from .models import Course, Assignment, User, Enrollment, AssignmentSubmission, AdminActivity
from django.utils import timezone
from pathlib import Path
from django.contrib.auth.password_validation import validate_password


# like a translator for DB and the frontend JSON
class CourseSerializer(serializers.ModelSerializer):

    lecturer = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role='lecturer', is_active=True),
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

    def validate_code(self, value):
        matches = Course.objects.filter(code__iexact=value.strip())
        if self.instance:
            matches = matches.exclude(pk=self.instance.pk)
        if matches.exists():
            raise serializers.ValidationError("A course with this code already exists.")
        return value.strip()


class AdminUserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, trim_whitespace=False)
    course_count = serializers.SerializerMethodField()
    enrollment_count = serializers.SerializerMethodField()
    submission_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'role',
            'is_active', 'date_joined', 'password', 'course_count',
            'enrollment_count', 'submission_count',
        ]
        read_only_fields = ['id', 'date_joined']

    def validate_role(self, value):
        if value not in [User.Role.STUDENT, User.Role.LECTURER]:
            raise serializers.ValidationError('Only student and lecturer accounts can be managed here.')
        return value

    def validate_username(self, value):
        matches = User.objects.filter(username__iexact=value.strip())
        if self.instance:
            matches = matches.exclude(pk=self.instance.pk)
        if matches.exists():
            raise serializers.ValidationError('A user with this username already exists.')
        return value.strip()

    def get_course_count(self, obj):
        return obj.taught_courses.count()

    def get_enrollment_count(self, obj):
        return obj.enrollments.count()

    def get_submission_count(self, obj):
        return obj.assignment_submissions.count()

    def validate(self, attrs):
        if not self.instance and not attrs.get('password'):
            raise serializers.ValidationError({'password': 'A temporary password is required.'})
        if attrs.get('password'):
            candidate = self.instance or User(
                username=attrs.get('username', ''),
                email=attrs.get('email', ''),
                first_name=attrs.get('first_name', ''),
                last_name=attrs.get('last_name', ''),
            )
            validate_password(attrs['password'], user=candidate)
        return attrs

    def create(self, validated_data):
        password = validated_data.pop('password')
        return User.objects.create_user(password=password, **validated_data)

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class AdminActivitySerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(source='actor.username', read_only=True, default='System')

    class Meta:
        model = AdminActivity
        fields = ['id', 'actor_username', 'action', 'object_type', 'object_id', 'description', 'created_at']


# like a translator for DB and the frontend JSON
# got built-in validation
class AssignmentSerializer(serializers.ModelSerializer):
    course_title = serializers.CharField(source='course.title', read_only=True)
    course_code = serializers.CharField(source='course.code', read_only=True)
    lecturer_name = serializers.CharField(source='course.lecturer.username', read_only=True)
    submission_id = serializers.SerializerMethodField()
    submission_status = serializers.SerializerMethodField()
    submitted_at = serializers.SerializerMethodField()
    submission_is_late = serializers.SerializerMethodField()
    submission_attempt_count = serializers.SerializerMethodField()

    class Meta:
        model = Assignment
        fields = [
            'id', 'title', 'course', 'course_title', 'course_code',
            'lecturer_name', 'due_date', 'max_mark',
            'allow_late_submissions', 'max_attempts', 'submission_id',
            'submission_status', 'submitted_at', 'submission_is_late',
            'submission_attempt_count',
        ]
        read_only_fields = [
            'course_title', 'course_code', 'lecturer_name',
            'submission_id', 'submission_status', 'submitted_at',
            'submission_is_late', 'submission_attempt_count',
        ]

    # validate_ automatically selects this method when validating the due date
    def validate_due_date(self, value):
        if value is not None and value < timezone.now():
            raise serializers.ValidationError("Due date cannot be in the past")
        return value

    def validate_max_mark(self, value):
        if value <= 0:
            raise serializers.ValidationError('Maximum mark must be greater than zero.')
        return value

    def validate_max_attempts(self, value):
        if value < 1:
            raise serializers.ValidationError('At least one submission attempt is required.')
        if value > 20:
            raise serializers.ValidationError('Maximum attempts cannot exceed 20.')
        return value

    def get_submission(self, obj):
        request = self.context.get('request')
        if not request or request.user.role != 'student':
            return None
        return obj.submissions.filter(student=request.user).first()

    def get_submission_id(self, obj):
        submission = self.get_submission(obj)
        return submission.id if submission else None

    def get_submission_status(self, obj):
        submission = self.get_submission(obj)
        return submission.status if submission else None

    def get_submitted_at(self, obj):
        submission = self.get_submission(obj)
        return submission.submitted_at if submission else None

    def get_submission_is_late(self, obj):
        submission = self.get_submission(obj)
        return submission.is_late if submission else False

    def get_submission_attempt_count(self, obj):
        submission = self.get_submission(obj)
        return submission.attempt_count if submission else 0


class AssignmentSubmissionSerializer(serializers.ModelSerializer):
    assignment_title = serializers.CharField(source='assignment.title', read_only=True)
    course_title = serializers.CharField(source='assignment.course.title', read_only=True)
    course_code = serializers.CharField(source='assignment.course.code', read_only=True)
    student_username = serializers.CharField(source='student.username', read_only=True)
    status = serializers.CharField(read_only=True)
    is_late = serializers.BooleanField(read_only=True)
    max_mark = serializers.DecimalField(source='assignment.max_mark', max_digits=7, decimal_places=2, read_only=True)
    percentage = serializers.SerializerMethodField()
    file_name = serializers.SerializerMethodField()
    file = serializers.FileField(write_only=True, required=True)
    assignment_id = serializers.PrimaryKeyRelatedField(
        source='assignment', queryset=Assignment.objects.all(),
    )

    class Meta:
        model = AssignmentSubmission
        fields = [
            'id', 'assignment_id', 'assignment_title', 'course_title',
            'course_code', 'student', 'student_username', 'file', 'file_name',
            'submitted_at', 'attempt_count', 'status', 'is_late', 'mark',
            'max_mark', 'percentage', 'feedback', 'graded_at',
        ]
        read_only_fields = [
            'student', 'submitted_at', 'attempt_count', 'status', 'is_late',
            'mark', 'feedback', 'graded_at',
        ]

    def get_file_name(self, obj):
        return Path(obj.file.name).name if obj.file else None

    def get_percentage(self, obj):
        if obj.mark is None or not obj.assignment.max_mark:
            return None
        return round(float(obj.mark / obj.assignment.max_mark * 100), 2)

    def validate_file(self, uploaded_file):
        allowed_extensions = {
            '.pdf', '.doc', '.docx', '.odt', '.rtf', '.txt', '.zip',
            '.ppt', '.pptx', '.xls', '.xlsx', '.csv', '.png', '.jpg', '.jpeg',
        }
        extension = Path(uploaded_file.name).suffix.lower()
        if extension not in allowed_extensions:
            raise serializers.ValidationError(
                'Upload a PDF, Office/OpenDocument file, text, image, or ZIP archive.'
            )
        if uploaded_file.size > 20 * 1024 * 1024:
            raise serializers.ValidationError('The maximum upload size is 20 MB.')
        signature = uploaded_file.read(16)
        uploaded_file.seek(0)
        valid_signature = True
        if extension == '.pdf':
            valid_signature = signature.startswith(b'%PDF-')
        elif extension in {'.zip', '.docx', '.odt', '.pptx', '.xlsx'}:
            valid_signature = signature.startswith(b'PK\x03\x04')
        elif extension in {'.doc', '.ppt', '.xls'}:
            valid_signature = signature.startswith(b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1')
        elif extension == '.png':
            valid_signature = signature.startswith(b'\x89PNG\r\n\x1a\n')
        elif extension in {'.jpg', '.jpeg'}:
            valid_signature = signature.startswith(b'\xff\xd8\xff')
        elif extension == '.rtf':
            valid_signature = signature.lstrip().startswith(b'{\\rtf')
        else:
            valid_signature = b'\x00' not in signature
        if not valid_signature:
            raise serializers.ValidationError('The file contents do not match the selected file type.')
        return uploaded_file


class GradeSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssignmentSubmission
        fields = ['mark', 'feedback']

    def validate_mark(self, value):
        if value < 0:
            raise serializers.ValidationError('Mark cannot be negative.')
        if value > self.instance.assignment.max_mark:
            raise serializers.ValidationError(
                f'Mark cannot exceed {self.instance.assignment.max_mark}.'
            )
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
