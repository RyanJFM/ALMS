import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getCourseCatalog } from '../api/courses'
import {
    getEnrollments,
    requestEnrollment,
} from '../api/enrollments'
import '../styles/student-course-catalog.css'

function StudentCourseCatalog() {
    const { accessToken } = useAuth()

    const [courses, setCourses] = useState([])
    const [enrollments, setEnrollments] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [requestingCourseId, setRequestingCourseId] = useState(null)
    const [message, setMessage] = useState('')

    const loadCatalog = useCallback(async () => {
        const [courseData, enrollmentData] = await Promise.all([
            getCourseCatalog(accessToken),
            getEnrollments(accessToken),
        ])

        setCourses(courseData)
        setEnrollments(enrollmentData)
    }, [accessToken])

    useEffect(() => {
        async function loadPage() {
            try {
                await loadCatalog()
            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        loadPage()
    }, [loadCatalog])

    function getEnrollment(courseId) {
        return enrollments.find(
            (enrollment) =>
                String(enrollment.course.id) === String(courseId)
        )
    }

    async function handleRequest(courseId) {
        try {
            setRequestingCourseId(courseId)
            setError('')
            setMessage('')

            await requestEnrollment(courseId, accessToken)
            await loadCatalog()

            setMessage('Your enrollment request has been submitted.')
        } catch (err) {
            setError(err.message)
        } finally {
            setRequestingCourseId(null)
        }
    }

    // Group all courses by the lecturer who teaches them.
    const coursesByLecturer = courses.reduce((groups, course) => {
        const lecturerName =
            course.lecturer_name || 'Lecturer unavailable'

        if (!groups[lecturerName]) {
            groups[lecturerName] = []
        }

        groups[lecturerName].push(course)

        return groups
    }, {})

    if (loading) {
        return (
            <section className="catalog-page">
                <p className="catalog-message">Loading course catalog...</p>
            </section>
        )
    }

    return (
        <section className="catalog-page">
            <div className="catalog-heading">
                <div>
                    <p className="page-eyebrow">EXPLORE LEARNING</p>
                    <h1>Course Catalog</h1>
                    <p className="catalog-subtitle">
                        Browse courses and request to join.
                    </p>
                </div>

                <span className="catalog-count">
                    {courses.length} courses
                </span>
            </div>

            {error && (
                <p className="catalog-alert catalog-alert-error">
                    {error}
                </p>
            )}

            {message && (
                <p className="catalog-alert catalog-alert-success">
                    {message}
                </p>
            )}

            {!error && courses.length === 0 && (
                <div className="catalog-empty">
                    <h3>No courses available</h3>
                    <p>There are currently no courses in the catalog.</p>
                </div>
            )}

            {Object.entries(coursesByLecturer).map(
                ([lecturerName, lecturerCourses]) => (
                    <div
                        className="lecturer-course-group"
                        key={lecturerName}
                    >
                        <div className="lecturer-group-heading">
                            <div className="lecturer-avatar">
                                {lecturerName.charAt(0).toUpperCase()}
                            </div>

                            <div>
                                <h2>{lecturerName}</h2>
                                <p>
                                    {lecturerCourses.length}{' '}
                                    {lecturerCourses.length === 1
                                        ? 'course'
                                        : 'courses'}
                                </p>
                            </div>
                        </div>

                        <div className="catalog-course-grid">
                            {lecturerCourses.map((course) => {
                                const enrollment = getEnrollment(course.id)
                                const status = enrollment?.status

                                let buttonLabel = 'Request to Join'
                                let buttonDisabled = false

                                if (status === 'approved') {
                                    buttonLabel = 'Enrolled'
                                    buttonDisabled = true
                                } else if (status === 'pending') {
                                    buttonLabel = 'Request Pending'
                                    buttonDisabled = true
                                } else if (status === 'rejected') {
                                    buttonLabel = 'Request Again'
                                }

                                const isRequesting =
                                    String(requestingCourseId) ===
                                    String(course.id)

                                return (
                                    <article
                                        className="catalog-course-card"
                                        key={course.id}
                                    >
                                        <p className="catalog-course-code">
                                            {course.code}
                                        </p>

                                        <h3>{course.title}</h3>

                                        <p className="catalog-course-lecturer">
                                            {lecturerName}
                                        </p>

                                        <button
                                            className="catalog-request-button"
                                            disabled={
                                                buttonDisabled || isRequesting
                                            }
                                            onClick={() =>
                                                handleRequest(course.id)
                                            }
                                        >
                                            {isRequesting
                                                ? 'Requesting...'
                                                : buttonLabel}
                                        </button>
                                    </article>
                                )
                            })}
                        </div>
                    </div>
                )
            )}
        </section>
    )
}

export default StudentCourseCatalog