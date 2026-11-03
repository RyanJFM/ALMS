import { useAuth } from '../context/AuthContext'

function StudentDashboard() {
    const { currentUser, logout } = useAuth()

    return (
        <div>
            <h1>Student Dashboard</h1>

            <p>Welcome, {currentUser.username}!</p>
            <p>Role: {currentUser.role}</p>

            <button onClick={logout}>
                Logout
            </button>
        </div>
    )
}

export default StudentDashboard