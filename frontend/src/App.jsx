import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from 'react-router-dom'

import StudentCourseCatalog from './pages/StudentCourseCatalog'
import LoginPage from './pages/LoginPage'
import StudentDashboard from './pages/StudentDashboard'
import CourseAssignments from './pages/CourseAssignments'
import ProtectedRoute from './components/routing/ProtectedRoute'
import LecturerDashboard from './pages/LecturerDashboard'
import LecturerCourseAssignments from './pages/LecturerCourseAssignments'
import DashboardLayout from './components/layout/DashboardLayout'
import LecturerEnrollmentRequests from './pages/LecturerEnrollmentRequests'
import AssignmentSubmissionPage from './pages/AssignmentSubmissionPage'
import StudentGrades from './pages/StudentGrades'
import LecturerAssignmentSubmissions from './pages/LecturerAssignmentSubmissions'
import AdminDashboard from './pages/AdminDashboard'
import AdminManagementPage from './pages/AdminManagementPage'

function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* Public route */}
                <Route path="/login" element={<LoginPage />} />

                {/* Protected student routes */}
                <Route element={<ProtectedRoute allowedRoles={['student']} />}>
                    <Route element={<DashboardLayout />}>
                        <Route path="/student" element={<StudentDashboard />} />

                        <Route
                            path="/student/catalog"
                            element={<StudentCourseCatalog />}
                        />

                        <Route
                            path="/student/courses/:courseId"
                            element={<CourseAssignments />}
                        />
                        <Route
                            path="/student/assignments/:assignmentId"
                            element={<AssignmentSubmissionPage />}
                        />
                        <Route path="/student/grades" element={<StudentGrades />} />
                    </Route>
                </Route>

                {/* Protected lecturer routes */}
                <Route element={<ProtectedRoute allowedRoles={['lecturer']} />}>
                    <Route element={<DashboardLayout />}>
                        <Route
                            path="/lecturer"
                            element={<LecturerDashboard />}
                        />

                        <Route
                            path="/lecturer/enrollment-requests"
                            element={<LecturerEnrollmentRequests />}
                        />

                        <Route
                            path="/lecturer/courses/:courseId"
                            element={<LecturerCourseAssignments />}
                        />
                        <Route
                            path="/lecturer/assignments/:assignmentId/submissions"
                            element={<LecturerAssignmentSubmissions />}
                        />
                    </Route>
                </Route>

                {/* Protected administrator routes */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                    <Route element={<DashboardLayout />}>
                        <Route path="/admin" element={<AdminDashboard />} />
                        <Route path="/admin/:section" element={<AdminManagementPage />} />
                    </Route>
                </Route>

                {/* Default route */}
                <Route path="/" element={<Navigate to="/login" replace />} />

            </Routes>
        </BrowserRouter>
    )
}

export default App
