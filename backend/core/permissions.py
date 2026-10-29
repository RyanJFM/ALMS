from rest_framework.permissions import BasePermission, SAFE_METHODS

class IsLecturerOrAdmin(BasePermission):

    def has_permission(self, request, view):

        if request.method in SAFE_METHODS:
            return True

        elif request.method in ["POST", "PUT", "PATCH", "DELETE"] and request.user.role in ["lecturer", "admin"]:
            return True

        return False
