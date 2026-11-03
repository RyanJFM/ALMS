from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import CourseViewSet, EnrollmentViewSet, AssignmentViewSet, CurrentUserView

router = DefaultRouter()

# direct courses
router.register('courses', CourseViewSet, basename='course')
# direct enrollments
router.register('enrollments', EnrollmentViewSet, basename='enrollment')
# direct assignments
router.register('assignments', AssignmentViewSet, basename='assignment')

urlpatterns = [
    path('me/', CurrentUserView.as_view(), name='current-user'),
]

urlpatterns += router.urls
