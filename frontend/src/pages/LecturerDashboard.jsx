import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getCourses } from '../api/courses'

function LecturerDashboard() {
    const { accessToken, currentUser } = useAuth()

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
        <section className="dashboard-page">

            <div className="page-heading">
                <div>
                    <p className="page-eyebrow">TEACHING</p>
                    <h1>My Courses</h1>
                </div>

                {!loading && !error && (
                    <span className="course-count">
                        {courses.length}
                    </span>
                )}
            </div>

            {loading && (
                <p className="dashboard-message">
                    Loading courses...
                </p>
            )}

            {error && (
                <p className="dashboard-error">{error}</p>
            )}

            {!loading && !error && courses.length === 0 && (
                <div className="empty-state">
                    <h3>No courses assigned</h3>
                </div>
            )}

            {!loading && !error && courses.length > 0 && (
                <div className="course-grid">

                    {courses.map((course) => (
                        <Link
                            to={`/lecturer/courses/${course.id}`}
                            className="course-card"
                            key={course.id}
                        >
                            <p className="course-code">
                                {course.code}
                            </p>

                            <h3>{course.title}</h3>

                            <p className="course-lecturer">
                                {currentUser.username}
                            </p>
                        </Link>
                    ))}

                </div>
            )}

        </section>
    )
}

export default LecturerDashboard