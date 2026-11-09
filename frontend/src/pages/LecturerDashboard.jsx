import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getCourses } from '../api/courses'
import '../styles/lecturer-dashboard.css'

function LecturerDashboard() {
    const { currentUser, accessToken, logout } = useAuth()

    const [courses, setCourses] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        async function loadCourses() {
            try {
                // Fetch courses belonging to the logged-in lecturer.
                const courseData = await getCourses(accessToken)

                setCourses(courseData)
            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        loadCourses()
    }, [accessToken])

    return (
        <div className="lecturer-dashboard">

            {/* Dashboard header */}
            <header className="lecturer-header">
                <div>
                    <p className="dashboard-label">LECTURER PORTAL</p>
                    <h1>Welcome, {currentUser.username}</h1>
                    <p>Manage your courses and assignments.</p>
                </div>

                <button
                    className="lecturer-logout-button"
                    onClick={logout}
                >
                    Logout
                </button>
            </header>

            {/* Courses section */}
            <section className="lecturer-courses-section">
                <div className="lecturer-section-heading">
                    <div>
                        <h2>My Courses</h2>
                        <p>Courses assigned to you.</p>
                    </div>

                    <span className="lecturer-course-count">
                        {courses.length} courses
                    </span>
                </div>

                {loading && (
                    <p className="lecturer-message">
                        Loading your courses...
                    </p>
                )}

                {error && (
                    <p className="lecturer-error">
                        {error}
                    </p>
                )}

                {!loading && !error && courses.length === 0 && (
                    <div className="lecturer-empty-state">
                        <h3>No courses assigned yet</h3>
                        <p>
                            You don't currently have any courses assigned to you.
                        </p>
                    </div>
                )}

                {!loading && !error && courses.length > 0 && (
                    <div className="lecturer-course-grid">
                        {courses.map((course) => (
                            <Link
                                to={`/lecturer/courses/${course.id}`}
                                className="lecturer-course-link"
                                key={course.id}
                            >
                                <article className="lecturer-course-card">
                                    <p className="lecturer-course-code">
                                        {course.code}
                                    </p>

                                    <h3>{course.title}</h3>

                                    <p className="lecturer-course-info">
                                        View assignments →
                                    </p>
                                </article>
                            </Link>
                        ))}
                    </div>
                )}
            </section>

        </div>
    )
}

export default LecturerDashboard