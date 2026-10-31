from rest_framework.test import APITestCase
from rest_framework import status

from core.models import User, Course, Enrollment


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

        self.assertFalse(
            Enrollment.objects.filter(
                id=self.enrollment.id
            ).exists()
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
            "/api/enrollments/",
            {
                "student": self.student.id,
                "course": self.other_course.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertIn("course", response.data)

    def test_lecturer_cannot_enroll_another_lecturer(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/enrollments/",
            {
                "student": self.other_lecturer.id,
                "course": self.course.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertIn("student", response.data)

    def test_lecturer_can_enroll_student_in_own_course(self):
        self.client.force_authenticate(user=self.lecturer)

        response = self.client.post(
            "/api/enrollments/",
            {
                "student": self.other_student.id,
                "course": self.course.id,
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
            "/api/enrollments/",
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