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
            course=self.course
        )

        Enrollment.objects.create(
            student=self.other_student,
            course=self.other_course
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