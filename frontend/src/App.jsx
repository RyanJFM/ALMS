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
                            path="/student/courses/:courseId"
                            element={<CourseAssignments />}
                        />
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
                            path="/lecturer/courses/:courseId"
                            element={<LecturerCourseAssignments />}
                        />
                    </Route>
                </Route>

                <Route
                    path="/student/catalog"
                    element={<StudentCourseCatalog />}
                />

                {/* Default route */}
                <Route path="/" element={<Navigate to="/login" replace />} />

            </Routes>
        </BrowserRouter>
    )
}

export default App