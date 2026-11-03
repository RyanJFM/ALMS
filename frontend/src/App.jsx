import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from 'react-router-dom'

import LoginPage from './pages/LoginPage'
import StudentDashboard from './pages/StudentDashboard'
import ProtectedRoute from './components/routing/ProtectedRoute'

function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* Public route */}
                <Route path="/login" element={<LoginPage />} />

                {/* Protected student routes */}
                <Route element={<ProtectedRoute allowedRoles={['student']} />}>
                    <Route path="/student" element={<StudentDashboard />} />
                </Route>

                {/* Default route */}
                <Route path="/" element={<Navigate to="/login" replace />} />

            </Routes>
        </BrowserRouter>
    )
}

export default App