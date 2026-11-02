from rest_framework.permissions import BasePermission, SAFE_METHODS

class IsLecturerOrAdmin(BasePermission):

    def has_permission(self, request, view):

        if request.method in SAFE_METHODS:
            return True

        elif request.method in ["POST", "PUT", "PATCH", "DELETE"] and request.user.role in ["lecturer", "admin"]:
            return True

        return False

# who can manage course enrollments
class CanManageEnrollments(BasePermission):

    # checks users acess to the API action
    def has_permission(self, request, view):
        # if it is a safe method allow it
        if request.method in SAFE_METHODS:
            return True
        # if it ain't a safe method allow if the dude is an lecturer or an admin
        return request.user.role in ["lecturer", "admin"]

    # is the user allowed to acess this paticular enrollment
    def has_object_permission(self, request, view, obj):

        # if request is a SAFE method allow it fam
        if request.method in SAFE_METHODS:
            return True

        # Admins can manage every enrollment
        if request.user.role == "admin":
            return True

        # Lecturers can manage enrollments only for their own courses
        if request.user.role == "lecturer":
            return obj.course.lecturer == request.user
        
        # if it is neither bro got no permission to manage enrollments
        return False

