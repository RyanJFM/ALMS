import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getEnrollments } from '../api/enrollments'
import '../styles/student-dashboard.css'

function StudentDashboard() {
    const { currentUser, accessToken, logout } = useAuth()

    const [enrollments, setEnrollments] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        async function loadDashboard() {
            try {
                // Fetch enrolled courses from Django
                const enrollmentData = await getEnrollments(accessToken)

                setEnrollments(enrollmentData)

            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        loadDashboard()
    }, [accessToken])

    return (
        <div className="student-dashboard">

            {/* Dashboard header */}
            <header className="dashboard-header">
                <div>
                    <p className="dashboard-label">STUDENT PORTAL</p>
                    <h1>Welcome back, {currentUser.username}!</h1>
                    <p className="dashboard-subtitle">
                        Here's an overview of your learning activities.
                    </p>
                </div>

                <button className="logout-button" onClick={logout}>
                    Logout <span aria-hidden="true">→</span>
                </button>
            </header>

            {/* Course overview */}
            <section className="courses-section">

                <div className="section-heading">
                    <div>
                        <p className="dashboard-label">YOUR LEARNING</p>
                        <h2>My Courses</h2>
                    </div>

                    {!loading && !error && (
                        <span className="course-count">
                            {enrollments.length} courses
                        </span>
                    )}
                </div>

                {loading && (
                    <p className="dashboard-message">
                        Loading your dashboard...
                    </p>
                )}

                {error && (
                    <p className="dashboard-error">{error}</p>
                )}

                {!loading && !error && enrollments.length === 0 && (
                    <div className="empty-state">
                        <h3>No courses yet</h3>
                        <p>You haven't enrolled in any courses yet.</p>
                    </div>
                )}

                {!loading && !error && enrollments.length > 0 && (
                    <div className="course-grid">

                        {enrollments.map((enrollment) => (
                            <Link
                                to={`/student/courses/${enrollment.course.id}`}
                                className="course-card"
                                key={enrollment.id}
                                style={{ textDecoration: 'none', color: 'inherit' }}
                            >
                                <div className="course-card-content">
                                    <p className="course-code">
                                        {enrollment.course.code}
                                    </p>

                                    <h3>{enrollment.course.title}</h3>

                                    <p className="course-lecturer">
                                        Lecturer: {
                                            enrollment.course.lecturer_name
                                            || 'Lecturer information unavailable'
                                        }
                                    </p>
                                </div>
                            </Link>
                        ))}

                    </div>
                )}
            </section>
        </div>
    )
}

export default StudentDashboard