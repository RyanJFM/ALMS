from rest_framework.routers import DefaultRouter
from .views import CourseViewSet, EnrollmentViewSet, AssignmentViewSet

router = DefaultRouter()

# direct courses
router.register('courses', CourseViewSet, basename='course')
# direct enrollments
router.register('enrollments', EnrollmentViewSet, basename='enrollment')
# direct assignments
router.register('assignments', AssignmentViewSet, basename='assignment')

urlpatterns = router.urls
