import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getEnrollments } from '../api/enrollments'
import { getAssignments } from '../api/assignments'
import '../styles/course-assignments.css'
import '../styles/assignment-workflow.css'

function CourseAssignments() {
    const { courseId } = useParams()
    const { accessToken } = useAuth()

    const [course, setCourse] = useState(null)
    const [assignments, setAssignments] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        async function loadCourseAssignments() {
            try {
                // Fetch enrolled courses and assignments
                const [enrollmentData, assignmentData] = await Promise.all([
                    getEnrollments(accessToken),
                    getAssignments(accessToken)
                ])

                // Find the selected course
                const selectedEnrollment = enrollmentData.find(
                    enrollment =>
                        String(enrollment.course.id) === String(courseId) &&
                        enrollment.status === 'approved'
                )

                if (!selectedEnrollment) {
                    throw new Error('Course not found in your enrollments.')
                }

                setCourse(selectedEnrollment.course)

                // Get only assignments belonging to this course
                const courseAssignments = assignmentData.filter(
                    assignment =>
                        String(assignment.course) === String(courseId)
                )

                setAssignments(courseAssignments)

            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        loadCourseAssignments()
    }, [accessToken, courseId])

    return (
        <div className="course-assignments-page">
            {loading && (
                <p className="dashboard-message">
                    Loading course assignments...
                </p>
            )}

            {error && (
                <p className="dashboard-error">{error}</p>
            )}

            {!loading && !error && course && (
                <>
                    {/* Course header */}
                    <header className="course-page-header">
                        <Link to="/student" className="course-back-button">
                            Back to My Courses
                        </Link>

                        <p className="dashboard-label">
                            COURSE ASSIGNMENTS
                        </p>

                        <div className="course-page-title">
                            <h1>{course.title}</h1>
                            <span className="course-code">{course.code}</span>
                        </div>

                        <p>
                            Lecturer: {
                                course.lecturer_name
                                || 'Lecturer information unavailable'
                            }
                        </p>
                    </header>

                    {/* Assignment list */}
                    <section className="assignments-section">
                        <div className="section-heading">
                            <h2>Assignments</h2>

                            <span className="course-count">
                                {assignments.length} assignments
                            </span>
                        </div>

                        {assignments.length === 0 ? (
                            <div className="empty-state">
                                <h3>No assignments yet</h3>
                                <p>
                                    There are currently no assignments
                                    available for this course.
                                </p>
                            </div>
                        ) : (
                            <div className="assignment-list">
                                {assignments.map((assignment) => (
                                    <article
                                        className="assignment-card"
                                        key={assignment.id}
                                    >
                                        <div>
                                            <h3>{assignment.title}</h3>

                                            <p>
                                                {assignment.due_date
                                                    ? `Due: ${new Date(assignment.due_date).toLocaleDateString()}`
                                                    : 'No due date'}
                                            </p>
                                            <p>Maximum mark: {assignment.max_mark}</p>
                                            <p>
                                                {assignment.submission_status
                                                    ? `Status: ${assignment.submission_status}${assignment.submission_is_late ? ' · Late' : ''}${assignment.submitted_at ? ` · ${new Date(assignment.submitted_at).toLocaleString()}` : ''}`
                                                    : 'Not submitted'}
                                            </p>
                                            {assignment.due_date &&
                                                new Date(assignment.due_date) < new Date() &&
                                                !assignment.submission_status && (
                                                    <p className="assignment-overdue">Overdue</p>
                                                )}
                                        </div>
                                        <Link
                                            to={`/student/assignments/${assignment.id}`}
                                            className="assignment-open-link"
                                        >
                                            {assignment.submission_status ? 'View submission' : 'Open assignment'}
                                        </Link>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    )
}

export default CourseAssignments
