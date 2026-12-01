import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getEnrollments } from '../api/enrollments'
import "../styles/student-course-catalog.css";

function StudentDashboard() {
    const { accessToken } = useAuth()

    const [enrollments, setEnrollments] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Only show courses that the lecturer has approved.
    const approvedEnrollments = enrollments.filter(
        (enrollment) => enrollment.status === 'approved'
    )

    useEffect(() => {
        async function loadDashboard() {
            try {
                // Fetch enrollment records from Django.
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
        <section className="dashboard-page">

            <div className="page-heading">
                <div>
                    <p className="page-eyebrow">YOUR LEARNING</p>
                    <h1>My Courses</h1>
                </div>

                <div className="dashboard-heading-actions">
                    {!loading && !error && (
                        <span className="course-count">
                            {approvedEnrollments.length}
                        </span>
                    )}

                    <Link
                        to="/student/catalog"
                        className="catalog-browse-link"
                    >
                        Browse Courses
                    </Link>
                </div>
            </div>

            {loading && (
                <p className="dashboard-message">
                    Loading courses...
                </p>
            )}

            {error && (
                <p className="dashboard-error">
                    {error}
                </p>
            )}

            {!loading && !error && approvedEnrollments.length === 0 && (
                <div className="empty-state">
                    <h3>No courses yet</h3>
                    <p>
                        Browse the course catalog and request to join a course.
                    </p>

                    <Link
                        to="/student/catalog"
                        className="catalog-browse-link"
                    >
                        Browse Courses
                    </Link>
                </div>
            )}

            {!loading && !error && approvedEnrollments.length > 0 && (
                <div className="course-grid">

                    {approvedEnrollments.map((enrollment) => (
                        <Link
                            to={`/student/courses/${enrollment.course.id}`}
                            className="course-card"
                            key={enrollment.id}
                        >
                            <p className="course-code">
                                {enrollment.course.code}
                            </p>

                            <h3>{enrollment.course.title}</h3>

                            <p className="course-lecturer">
                                {enrollment.course.lecturer_name
                                    || 'Lecturer unavailable'}
                            </p>
                        </Link>
                    ))}

                </div>
            )}

        </section>
    )
}

export default StudentDashboard