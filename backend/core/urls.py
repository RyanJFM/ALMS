from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import (
    CourseViewSet, EnrollmentViewSet, AssignmentViewSet,
    AssignmentSubmissionViewSet, CurrentUserView, AdminDashboardView,
    AdminUserViewSet, AdminActivityViewSet,
)

router = DefaultRouter()

# direct courses
router.register('courses', CourseViewSet, basename='course')
# direct enrollments
router.register('enrollments', EnrollmentViewSet, basename='enrollment')
# direct assignments
router.register('assignments', AssignmentViewSet, basename='assignment')
router.register('submissions', AssignmentSubmissionViewSet, basename='submission')
router.register('admin/users', AdminUserViewSet, basename='admin-user')
router.register('admin/activities', AdminActivityViewSet, basename='admin-activity')

urlpatterns = [
    path('me/', CurrentUserView.as_view(), name='current-user'),
    path('admin/dashboard/', AdminDashboardView.as_view(), name='admin-dashboard'),
]

urlpatterns += router.urls
