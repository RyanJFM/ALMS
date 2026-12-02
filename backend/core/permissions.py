from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsAdminRole(BasePermission):
    message = "Administrator access is required."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == "admin"
        )

class IsLecturerOrAdmin(BasePermission):

    def has_permission(self, request, view):

        if request.method in SAFE_METHODS:
            return True

        elif request.method in ["POST", "PUT", "PATCH", "DELETE"] and request.user.role in ["lecturer", "admin"]:
            return True

        return False

# who can manage course enrollments
class CanManageEnrollments(BasePermission):

    # checks users access to the API action
    def has_permission(self, request, view):

        # Safe methods are allowed for authenticated users.
        if request.method in SAFE_METHODS:
            return True

        # Students can only submit enrollment requests.
        if view.action == "join":
            return request.user.role == "student"

        # Lecturers and admins can review requests or directly assign students.
        if view.action in ["approve", "reject", "assign", "destroy"]:
            return request.user.role in ["lecturer", "admin"]

        return False

    # Is the user allowed to access this particular enrollment?
    def has_object_permission(self, request, view, obj):

        # Safe methods are allowed.
        if request.method in SAFE_METHODS:
            return True

        # Admins can manage every enrollment.
        if request.user.role == "admin":
            return True

        # Lecturers can manage enrollments only for their own courses.
        if request.user.role == "lecturer":
            return obj.course.lecturer == request.user

        return False
