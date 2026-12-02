from rest_framework.test import APITestCase
from rest_framework import status
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.utils import timezone
from datetime import timedelta
import tempfile

from core.models import User, Course, Enrollment, Assignment, AdminActivity, AssignmentSubmission


class EnrollmentSecurityTests(APITestCase):

    # create the appropirate Users and Relations
    def setUp(self):
        # Create users
        self.student = User.objects.create_user(
            username="student_test",
            password="test123",
            role="student"
        )

        self.other_student = User.objects.create_user(
            username="other_student",
            password="test123",
            role="student"
        )

        self.lecturer = User.objects.create_user(
            username="lecturer_test",
            password="test123",
            role="lecturer"
        )

        self.other_lecturer = User.objects.create_user(
            username="other_lecturer",
            password="test123",
            role="lecturer"
        )

        self.admin = User.objects.create_user(
            username="admin_test",
            password="test123",
            role="admin"
        )

        # Create courses
        self.course = Course.objects.create(
            title="Test Course",
            code="TEST101",
            lecturer=self.lecturer
        )

        self.other_course = Course.objects.create(
            title="Other Test Course",
            code="TEST102",
            lecturer=self.other_lecturer
        )

        # Create enrollments
        self.enrollment = Enrollment.objects.create(
            student=self.student,
            course=self.course
        )

        self.other_enrollment = Enrollment.objects.create(
            student=self.other_student,
            course=self.other_course
        )


    def test_student_only_sees_own_enrollments(self):
            
        self.client.force_authenticate(user=self.student)

        response = self.client.get("/api/enrollments/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertEqual(len(response.data), 1)

        self.assertEqual(
            response.data[0]["student"],
            self.student.id
        )

    def test_student_cannot_create_enrollment(self):
        self.client.force_authenticate(user=self.student)

        response = self.client.post(
            "/api/enrollments/",
            {
                "student": self.student.id,
                "course": self.other_course.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_lecturer_cannot_delete_other_lecturers_enrollment(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.delete(
            f"/api/enrollments/{self.other_enrollment.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

        # Confirm the enrollment still exists.
        self.assertTrue(
            Enrollment.objects.filter(
                id=self.other_enrollment.id
            ).exists()
        )

    def test_lecturer_can_delete_own_course_enrollment(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.delete(
            f"/api/enrollments/{self.enrollment.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )
    def test_admin_can_delete_any_enrollment(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.delete(
            f"/api/enrollments/{self.other_enrollment.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.assertFalse(
            Enrollment.objects.filter(
                id=self.other_enrollment.id
            ).exists()
        )

    def test_lecturer_cannot_enroll_student_in_other_lecturers_course(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/enrollments/assign/",
            {
                "student_id": self.student.id,
                "course_id": self.other_course.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_lecturer_cannot_enroll_another_lecturer(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/enrollments/assign/",
            {
                "student_id": self.other_lecturer.id,
                "course_id": self.course.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertIn(
            "The selected user is not a student.",
            str(response.data),
        )

    def test_lecturer_can_enroll_student_in_own_course(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/enrollments/assign/",
            {
                "student_id": self.other_student.id,
                "course_id": self.course.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertTrue(
            Enrollment.objects.filter(
                student=self.other_student,
                course=self.course,
            ).exists()
        )

    def test_student_cannot_be_enrolled_twice_in_same_course(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/enrollments/assign/",
            {
                "student": self.student.id,
                "course": self.course.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

class CourseSecurityTests(APITestCase):

    def setUp(self):
        self.student = User.objects.create_user(
            username="course_student",
            password="test123",
            role="student"
        )

        self.other_student = User.objects.create_user(
            username="course_other_student",
            password="test123",
            role="student"
        )

        self.lecturer = User.objects.create_user(
            username="course_lecturer",
            password="test123",
            role="lecturer"
        )

        self.other_lecturer = User.objects.create_user(
            username="course_other_lecturer",
            password="test123",
            role="lecturer"
        )

        self.admin = User.objects.create_user(
            username="course_admin",
            password="test123",
            role="admin"
        )

        self.course = Course.objects.create(
            title="Machine Learning",
            code="ML101",
            lecturer=self.lecturer
        )

        self.other_course = Course.objects.create(
            title="Cybersecurity",
            code="CYB101",
            lecturer=self.other_lecturer
        )

        Enrollment.objects.create(
            student=self.student,
            course=self.course,
            status=Enrollment.Status.APPROVED
        )

        Enrollment.objects.create(
            student=self.other_student,
            course=self.other_course,
            status=Enrollment.Status.APPROVED
        )

    def test_student_only_sees_enrolled_courses(self):
        self.client.force_authenticate(user=self.student)

        response = self.client.get("/api/courses/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["id"], self.course.id)

    def test_lecturer_only_sees_own_courses(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.get("/api/courses/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["id"], self.course.id)

    def test_admin_can_see_all_courses(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get("/api/courses/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_student_cannot_create_course(self):
        self.client.force_authenticate(user=self.student)

        response = self.client.post(
            "/api/courses/",
            {
                "title": "Unauthorized Course",
                "code": "BAD101",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_lecturer_creates_course_under_own_account(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/courses/",
            {
                "title": "Database Systems",
                "code": "DB101",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertEqual(
            response.data["lecturer"],
            self.lecturer.id,
        )

    def test_lecturer_cannot_change_course_owner(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.patch(
            f"/api/courses/{self.course.id}/",
            {
                "lecturer": self.other_lecturer.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.course.refresh_from_db()

        self.assertEqual(self.course.lecturer, self.lecturer)

    def test_lecturer_cannot_update_another_lecturers_course(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.patch(
            f"/api/courses/{self.other_course.id}/",
            {
                "title": "Hacked Course",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

        self.other_course.refresh_from_db()

        self.assertEqual(
            self.other_course.title,
            "Cybersecurity",
        )

    def test_lecturer_cannot_delete_another_lecturers_course(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.delete(
            f"/api/courses/{self.other_course.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

        self.assertTrue(
            Course.objects.filter(id=self.other_course.id).exists()
        )

    def test_lecturer_can_update_own_course(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.patch(
            f"/api/courses/{self.course.id}/",
            {"title": "Advanced Machine Learning"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.course.refresh_from_db()

        self.assertEqual(self.course.title, "Advanced Machine Learning")

    def test_lecturer_can_delete_own_course(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.delete(
            f"/api/courses/{self.course.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.assertFalse(
            Course.objects.filter(id=self.course.id).exists()
        )

    def test_student_cannot_delete_course(self):
        self.client.force_authenticate(user=self.student)

        response = self.client.delete(
            f"/api/courses/{self.course.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.assertTrue(
            Course.objects.filter(id=self.course.id).exists()
        )

class AssignmentSecurityTests(APITestCase):

    def setUp(self):
        self.student = User.objects.create_user(
            username="assignment_student",
            password="test123",
            role="student"
        )

        self.other_student = User.objects.create_user(
            username="assignment_other_student",
            password="test123",
            role="student"
        )

        self.lecturer = User.objects.create_user(
            username="assignment_lecturer",
            password="test123",
            role="lecturer"
        )

        self.other_lecturer = User.objects.create_user(
            username="assignment_other_lecturer",
            password="test123",
            role="lecturer"
        )

        self.course = Course.objects.create(
            title="Machine Learning",
            code="ML101",
            lecturer=self.lecturer
        )

        self.other_course = Course.objects.create(
            title="Cybersecurity",
            code="CYB101",
            lecturer=self.other_lecturer
        )

        Enrollment.objects.create(
            student=self.student,
            course=self.course,
            status=Enrollment.Status.APPROVED
        )

        Enrollment.objects.create(
            student=self.other_student,
            course=self.other_course,
            status=Enrollment.Status.APPROVED
        )

        self.assignment = Assignment.objects.create(
            title="Neural Networks",
            course=self.course
        )

        self.other_assignment = Assignment.objects.create(
            title="Network Security",
            course=self.other_course
        )

        self.admin = User.objects.create_user(
            username="assignment_admin",
            password="test123",
            role="admin"
        )

    def test_student_only_sees_assignments_from_enrolled_courses(self):
        self.client.force_authenticate(user=self.student)

        response = self.client.get("/api/assignments/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["id"], self.assignment.id)

    def test_lecturer_only_sees_own_assignments(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.get("/api/assignments/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["id"], self.assignment.id)

    def test_admin_can_see_all_assignments(self):

        self.client.force_authenticate(user=self.admin)

        response = self.client.get("/api/assignments/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_student_cannot_create_assignment(self):
        self.client.force_authenticate(user=self.student)

        response = self.client.post(
            "/api/assignments/",
            {
                "title": "Unauthorized Assignment",
                "course": self.course.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.assertFalse(
            Assignment.objects.filter(
                title="Unauthorized Assignment"
            ).exists()
        )

    def test_lecturer_cannot_create_assignment_for_another_lecturers_course(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/assignments/",
            {
                "title": "Unauthorized Assignment",
                "course": self.other_course.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.assertFalse(
            Assignment.objects.filter(
                title="Unauthorized Assignment"
            ).exists()
        )

    def test_lecturer_can_create_assignment_for_own_course(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/assignments/",
            {
                "title": "Deep Learning Assignment",
                "course": self.course.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertTrue(
            Assignment.objects.filter(
                title="Deep Learning Assignment",
                course=self.course,
            ).exists()
        )

    def test_student_cannot_update_assignment(self):
        self.client.force_authenticate(user=self.student)

        response = self.client.patch(
            f"/api/assignments/{self.assignment.id}/",
            {
                "title": "Hacked Assignment",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.assignment.refresh_from_db()

        self.assertEqual(
            self.assignment.title,
            "Neural Networks",
        )

    def test_student_cannot_delete_assignment(self):
        self.client.force_authenticate(user=self.student)

        response = self.client.delete(
            f"/api/assignments/{self.assignment.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.assertTrue(
            Assignment.objects.filter(
                id=self.assignment.id
            ).exists()
        )

    def test_lecturer_cannot_update_another_lecturers_assignment(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.patch(
            f"/api/assignments/{self.other_assignment.id}/",
            {
                "title": "Hacked Assignment",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

        self.other_assignment.refresh_from_db()

        self.assertEqual(
            self.other_assignment.title,
            "Network Security",
        )

    def test_lecturer_cannot_delete_another_lecturers_assignment(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.delete(
            f"/api/assignments/{self.other_assignment.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

        self.assertTrue(
            Assignment.objects.filter(
                id=self.other_assignment.id
            ).exists()
        )

    # 11. Lecturer can update own assignment
    def test_lecturer_can_update_own_assignment(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.patch(
            f"/api/assignments/{self.assignment.id}/",
            {"title": "Advanced Neural Networks"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assignment.refresh_from_db()
        self.assertEqual(self.assignment.title, "Advanced Neural Networks")


    # 12. Lecturer can delete own assignment
    def test_lecturer_can_delete_own_assignment(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.delete(
            f"/api/assignments/{self.assignment.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

        self.assertFalse(
            Assignment.objects.filter(id=self.assignment.id).exists()
        )


    # 13. Admin can create assignment
    def test_admin_can_create_assignment(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            "/api/assignments/",
            {
                "title": "Admin Created Assignment",
                "course": self.course.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        self.assertTrue(
            Assignment.objects.filter(
                title="Admin Created Assignment",
                course=self.course,
            ).exists()
        )


    # 14. Admin can update any assignment
    def test_admin_can_update_any_assignment(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            f"/api/assignments/{self.other_assignment.id}/",
            {"title": "Updated by Admin"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.other_assignment.refresh_from_db()
        self.assertEqual(self.other_assignment.title, "Updated by Admin")


    # 15. Admin can delete any assignment
    def test_admin_can_delete_any_assignment(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.delete(
            f"/api/assignments/{self.other_assignment.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

        self.assertFalse(
            Assignment.objects.filter(id=self.other_assignment.id).exists()
        )


    # 16. Student cannot access an assignment outside their enrollment
    def test_student_cannot_access_assignment_outside_enrollment(self):
        self.client.force_authenticate(user=self.student)

        response = self.client.get(
            f"/api/assignments/{self.other_assignment.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_assignment_rejects_nonexistent_course(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/assignments/",
            {
                "title": "Invalid Assignment",
                "course": 99999,
            },
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


    def test_assignment_rejects_past_due_date(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/assignments/",
            {
                "title": "Past Due Assignment",
                "course": self.course.id,
                "due_date": "2020-01-01T12:00:00Z",
            },
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


    def test_assignment_rejects_missing_title(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/assignments/",
            {
                "course": self.course.id,
            },
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


    def test_assignment_rejects_missing_course(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/assignments/",
            {
                "title": "Assignment Without Course",
            },
            format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_student_with_pending_enrollment_cannot_see_course(self):
        Enrollment.objects.filter(
            student=self.student,
            course=self.course
        ).update(status=Enrollment.Status.PENDING)

        self.client.force_authenticate(user=self.student)

        response = self.client.get("/api/courses/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)

    def test_student_with_rejected_enrollment_cannot_see_course(self):
        Enrollment.objects.filter(
            student=self.student,
            course=self.course
        ).update(status=Enrollment.Status.REJECTED)

        self.client.force_authenticate(user=self.student)

        response = self.client.get("/api/courses/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)

    def test_student_with_pending_enrollment_cannot_see_assignments(self):
        Enrollment.objects.filter(
            student=self.student,
            course=self.course
        ).update(status=Enrollment.Status.PENDING)

        self.client.force_authenticate(user=self.student)

        response = self.client.get("/api/assignments/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)

    def test_student_with_rejected_enrollment_cannot_see_assignments(self):
        Enrollment.objects.filter(
            student=self.student,
            course=self.course
        ).update(status=Enrollment.Status.REJECTED)

        self.client.force_authenticate(user=self.student)

        response = self.client.get("/api/assignments/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)


class AssignmentSubmissionSecurityTests(APITestCase):
    def setUp(self):
        self.media = tempfile.TemporaryDirectory()
        self.media_settings = override_settings(MEDIA_ROOT=self.media.name)
        self.media_settings.enable()
        self.student = User.objects.create_user("submission_student", password="pw", role="student")
        self.other_student = User.objects.create_user("other_submission_student", password="pw", role="student")
        self.lecturer = User.objects.create_user("submission_lecturer", password="pw", role="lecturer")
        self.other_lecturer = User.objects.create_user("other_submission_lecturer", password="pw", role="lecturer")
        self.course = Course.objects.create(title="Submissions", code="SUB101", lecturer=self.lecturer)
        self.other_course = Course.objects.create(title="Private", code="SUB102", lecturer=self.other_lecturer)
        self.assignment = Assignment.objects.create(title="Essay", course=self.course, max_mark=20)
        Enrollment.objects.create(student=self.student, course=self.course, status=Enrollment.Status.APPROVED)
        Enrollment.objects.create(student=self.other_student, course=self.course, status=Enrollment.Status.APPROVED)

    def tearDown(self):
        self.media_settings.disable()
        self.media.cleanup()

    def upload(self, assignment=None, name="work.txt", contents=b"Academic work"):
        return self.client.post("/api/submissions/", {
            "assignment_id": (assignment or self.assignment).id,
            "file": SimpleUploadedFile(name, contents, content_type="text/plain"),
        }, format="multipart")

    def test_approved_student_can_submit_and_download_own_file(self):
        self.client.force_authenticate(user=self.student)
        response = self.upload()
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        self.assertEqual(response.data["status"], "submitted")
        download = self.client.get(f"/api/submissions/{response.data['id']}/download/")
        self.assertEqual(download.status_code, status.HTTP_200_OK)
        self.assertIn(b"Academic work", b"".join(download.streaming_content))

    def test_pending_student_cannot_submit_or_read_assignment(self):
        Enrollment.objects.filter(student=self.other_student).update(status=Enrollment.Status.PENDING)
        self.client.force_authenticate(user=self.other_student)
        self.assertEqual(self.upload().status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get("/api/assignments/").data, [])

    def test_student_cannot_read_another_students_submission(self):
        self.client.force_authenticate(user=self.student)
        created = self.upload()
        self.client.force_authenticate(user=self.other_student)
        response = self.client.get(f"/api/submissions/{created.data['id']}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_student_submission_access_ends_when_enrollment_is_revoked(self):
        self.client.force_authenticate(user=self.student)
        created = self.upload()
        Enrollment.objects.filter(student=self.student, course=self.course).update(
            status=Enrollment.Status.REJECTED
        )
        response = self.client.get(f"/api/submissions/{created.data['id']}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_only_course_lecturer_can_grade_and_marks_are_bounded(self):
        self.client.force_authenticate(user=self.student)
        created = self.upload()
        self.client.force_authenticate(user=self.lecturer)
        invalid = self.client.patch(
            f"/api/submissions/{created.data['id']}/grade/",
            {"mark": 21, "feedback": "Too high"}, format="json",
        )
        self.assertEqual(invalid.status_code, status.HTTP_400_BAD_REQUEST)
        self.client.force_authenticate(user=self.other_lecturer)
        denied = self.client.patch(
            f"/api/submissions/{created.data['id']}/grade/",
            {"mark": 18}, format="json",
        )
        self.assertEqual(denied.status_code, status.HTTP_404_NOT_FOUND)
        self.client.force_authenticate(user=self.lecturer)
        graded = self.client.patch(
            f"/api/submissions/{created.data['id']}/grade/",
            {"mark": 18, "feedback": "Good work"}, format="json",
        )
        self.assertEqual(graded.status_code, status.HTTP_200_OK, graded.data)
        self.assertEqual(graded.data["status"], "graded")

    def test_upload_extension_and_deadline_policy_are_enforced(self):
        self.client.force_authenticate(user=self.student)
        invalid_file = self.upload(name="work.exe")
        self.assertEqual(invalid_file.status_code, status.HTTP_400_BAD_REQUEST)
        invalid_signature = self.upload(name="work.pdf")
        self.assertEqual(invalid_signature.status_code, status.HTTP_400_BAD_REQUEST)
        self.assignment.due_date = timezone.now() - timedelta(minutes=1)
        self.assignment.allow_late_submissions = False
        self.assignment.save()
        late = self.upload()
        self.assertEqual(late.status_code, status.HTTP_400_BAD_REQUEST)


class AdminManagementSecurityTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user("platform_admin", password="test-password", role="admin", is_staff=True, is_superuser=True)
        self.student = User.objects.create_user("platform_student", password="test-password", role="student")
        self.lecturer = User.objects.create_user("platform_lecturer", password="test-password", role="lecturer")
        self.course = Course.objects.create(title="Admin Course", code="ADM101", lecturer=self.lecturer)
        self.assignment = Assignment.objects.create(title="Admin Essay", course=self.course)
        self.enrollment = Enrollment.objects.create(student=self.student, course=self.course)

    def test_only_admin_can_use_admin_dashboard_and_user_endpoints(self):
        self.client.force_authenticate(user=self.student)
        self.assertEqual(self.client.get("/api/admin/dashboard/").status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get("/api/admin/users/").status_code, status.HTTP_403_FORBIDDEN)
        self.client.force_authenticate(user=self.lecturer)
        self.assertEqual(self.client.get("/api/admin/activities/").status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_dashboard_uses_database_counts(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.get("/api/admin/dashboard/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["totals"]["students"], 1)
        self.assertEqual(response.data["totals"]["lecturers"], 1)
        self.assertEqual(response.data["totals"]["courses"], 1)
        self.assertEqual(response.data["totals"]["assignments"], 1)
        self.assertEqual(response.data["totals"]["pending_enrollments"], 1)

    def test_admin_can_create_student_without_exposing_password(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.post("/api/admin/users/", {
            "username": "new_alms_student",
            "email": "new.student@example.edu",
            "first_name": "New",
            "last_name": "Student",
            "role": "student",
            "password": "Different-Strong-Password-792!",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        created = User.objects.get(username="new_alms_student")
        self.assertEqual(created.role, User.Role.STUDENT)
        self.assertTrue(created.check_password("Different-Strong-Password-792!"))
        self.assertNotIn("password", response.data)
        self.assertTrue(AdminActivity.objects.filter(action="user.created", object_id=str(created.id)).exists())

    def test_admin_can_change_enrollment_status_and_action_is_logged(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            f"/api/enrollments/{self.enrollment.id}/set-status/",
            {"status": "approved"}, format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.enrollment.refresh_from_db()
        self.assertEqual(self.enrollment.status, Enrollment.Status.APPROVED)
        self.assertEqual(self.enrollment.reviewed_by, self.admin)
        self.assertTrue(AdminActivity.objects.filter(action="enrollment.status_changed").exists())

    def test_admin_cannot_deactivate_own_account(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.delete(f"/api/admin/users/{self.admin.id}/")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)

    def test_admin_can_view_system_submissions_but_cannot_overwrite_grades(self):
        submission = AssignmentSubmission.objects.create(
            assignment=self.assignment,
            student=self.student,
            file="assignment_submissions/test.txt",
        )
        self.client.force_authenticate(user=self.admin)
        listing = self.client.get("/api/submissions/")
        self.assertEqual(listing.status_code, status.HTTP_200_OK)
        self.assertEqual(len(listing.data), 1)
        grade = self.client.patch(
            f"/api/submissions/{submission.id}/grade/",
            {"mark": 10}, format="json",
        )
        self.assertEqual(grade.status_code, status.HTTP_403_FORBIDDEN)

    def test_permanent_user_delete_requires_no_academic_records(self):
        self.client.force_authenticate(user=self.admin)
        with_records = self.client.delete(f"/api/admin/users/{self.student.id}/?permanent=true")
        self.assertEqual(with_records.status_code, status.HTTP_400_BAD_REQUEST)
        disposable = User.objects.create_user("disposable_user", password="test-password", role="student")
        deleted = self.client.delete(f"/api/admin/users/{disposable.id}/?permanent=true")
        self.assertEqual(deleted.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(User.objects.filter(pk=disposable.pk).exists())
