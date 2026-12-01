import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getCourses } from '../api/courses'
import {
    getEnrollments,
    approveEnrollment,
    rejectEnrollment
} from '../api/enrollments'
import {
    getAssignments,
    createAssignment,
    updateAssignment,
    deleteAssignment
} from '../api/assignments'
import '../styles/lecturer-course-assignments.css'
import '../styles/enrollment-requests.css'

// Convert a backend date into the format required by datetime-local.
function toLocalDateTimeValue(dateString) {
    if (!dateString) return ''

    const date = new Date(dateString)
    const offset = date.getTimezoneOffset() * 60000

    return new Date(date.getTime() - offset)
        .toISOString()
        .slice(0, 16)
}

function LecturerCourseAssignments() {
    const { courseId } = useParams()
    const { accessToken } = useAuth()

    const [course, setCourse] = useState(null)
    const [assignments, setAssignments] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Track enrollment requests for this course.
    const [pendingEnrollments, setPendingEnrollments] = useState([])
    const [enrollmentLoading, setEnrollmentLoading] = useState(true)
    const [enrollmentError, setEnrollmentError] = useState('')
    const [enrollmentSuccess, setEnrollmentSuccess] = useState('')
    const [enrollmentActionId, setEnrollmentActionId] = useState(null)

    // Store assignment form values.
    const [title, setTitle] = useState('')
    const [dueDate, setDueDate] = useState('')

    // Track assignment creation.
    const [creating, setCreating] = useState(false)
    const [createError, setCreateError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    // Track which assignment is currently being edited.
    const [editingAssignmentId, setEditingAssignmentId] = useState(null)

    // Store the values for the edit form.
    const [editTitle, setEditTitle] = useState('')
    const [editDueDate, setEditDueDate] = useState('')

    // Track assignment updates.
    const [updating, setUpdating] = useState(false)
    const [editError, setEditError] = useState('')
    const [editSuccessMessage, setEditSuccessMessage] = useState('')

    // Track assignment deletion.
    const [deletingAssignmentId, setDeletingAssignmentId] = useState(null)
    const [deleteError, setDeleteError] = useState('')

    // Fetch assignments belonging to the selected course.
    async function loadAssignments() {
        const assignmentData = await getAssignments(accessToken)

        const courseAssignments = assignmentData.filter(
            assignment =>
                String(assignment.course) === String(courseId)
        )

        setAssignments(courseAssignments)
    }

    // Fetch pending enrollment requests belonging to the selected course.
    async function loadEnrollments() {
        const enrollmentData = await getEnrollments(accessToken)

        const courseEnrollments = enrollmentData.filter(
            enrollment =>
                String(enrollment.course.id) === String(courseId) &&
                enrollment.status === 'pending'
        )

        setPendingEnrollments(courseEnrollments)
    }

    // Approve or reject a student's enrollment request.
    async function handleEnrollmentAction(enrollmentId, action) {
        setEnrollmentActionId(`${enrollmentId}-${action}`)
        setEnrollmentError('')
        setEnrollmentSuccess('')

        try {
            if (action === 'approve') {
                await approveEnrollment(enrollmentId, accessToken)
            } else {
                await rejectEnrollment(enrollmentId, accessToken)
            }

            // Refresh the requests after the lecturer's decision.
            await loadEnrollments()

            setEnrollmentSuccess(
                action === 'approve'
                    ? 'Enrollment request approved.'
                    : 'Enrollment request rejected.'
            )
        } catch (err) {
            setEnrollmentError(err.message)
        } finally {
            setEnrollmentActionId(null)
        }
    }

    useEffect(() => {
        async function loadCourseAssignments() {
            try {
                // Fetch the lecturer's courses and accessible assignments.
                const [courseData, assignmentData, enrollmentData] = await Promise.all([
                    getCourses(accessToken),
                    getAssignments(accessToken),
                    getEnrollments(accessToken)
                ])

                // Find the selected course among the lecturer's own courses.
                const selectedCourse = courseData.find(
                    item => String(item.id) === String(courseId)
                )

                if (!selectedCourse) {
                    throw new Error('Course not found in your courses.')
                }

                setCourse(selectedCourse)

                // Get only assignments belonging to the selected course.
                const courseAssignments = assignmentData.filter(
                    assignment =>
                        String(assignment.course) === String(courseId)
                )

                setAssignments(courseAssignments)

                // Keep only pending requests for the selected course.
                const courseEnrollments = enrollmentData.filter(
                    enrollment =>
                        String(enrollment.course.id) === String(courseId) &&
                        enrollment.status === 'pending'
                )

                setPendingEnrollments(courseEnrollments)

            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
                setEnrollmentLoading(false)
            }
        }

        loadCourseAssignments()
    }, [accessToken, courseId])

    // Handle assignment creation.
    async function handleCreateAssignment(event) {
        event.preventDefault()

        setCreating(true)
        setCreateError('')
        setSuccessMessage('')

        try {
            // Send the new assignment to Django.
            await createAssignment(
                {
                    title: title,
                    course: Number(courseId),
                    due_date: dueDate
                        ? new Date(dueDate).toISOString()
                        : null,
                },
                accessToken
            )

            // Clear the form.
            setTitle('')
            setDueDate('')

            // Refresh the assignment list.
            await loadAssignments()

            setSuccessMessage('Assignment created successfully!')

        } catch (err) {
            setCreateError(err.message)
        } finally {
            setCreating(false)
        }
    }

    // Delete an existing assignment.
    async function handleDeleteAssignment(assignmentId, assignmentTitle) {
        // Ask the lecturer to confirm before deleting.
        const confirmed = window.confirm(
            `Are you sure you want to delete "${assignmentTitle}"?`
        )

        if (!confirmed) return

        setDeletingAssignmentId(assignmentId)
        setDeleteError('')
        setEditSuccessMessage('')

        try {
            // Send DELETE request to Django.
            await deleteAssignment(assignmentId, accessToken)

            // Refresh the assignment list.
            await loadAssignments()

            setEditSuccessMessage('Assignment deleted successfully!')

        } catch (err) {
            setDeleteError(err.message)
        } finally {
            setDeletingAssignmentId(null)
        }
    }

    // Open the edit form for a selected assignment.
    function handleEditClick(assignment) {
        setEditingAssignmentId(assignment.id)
        setEditTitle(assignment.title)
        setEditDueDate(toLocalDateTimeValue(assignment.due_date))

        setEditError('')
        setEditSuccessMessage('')
    }

    // Cancel editing and close the edit form.
    function handleCancelEdit() {
        setEditingAssignmentId(null)
        setEditTitle('')
        setEditDueDate('')
        setEditError('')
    }

    // Save changes to an existing assignment.
    async function handleUpdateAssignment(event, assignmentId) {
        event.preventDefault()

        setUpdating(true)
        setEditError('')
        setEditSuccessMessage('')

        try {
            // Send only the editable fields to Django.
            await updateAssignment(
                assignmentId,
                {
                    title: editTitle,
                    due_date: editDueDate
                        ? new Date(editDueDate).toISOString()
                        : null,
                },
                accessToken
            )

            // Close the edit form.
            setEditingAssignmentId(null)
            setEditTitle('')
            setEditDueDate('')

            // Refresh the assignment list.
            await loadAssignments()

            setEditSuccessMessage('Assignment updated successfully!')

        } catch (err) {
            setEditError(err.message)
        } finally {
            setUpdating(false)
        }
    }

    return (
        <div className="lecturer-course-page">

            <Link to="/lecturer" className="lecturer-back-link">
                ← Back to My Courses
            </Link>

            {loading && (
                <p>Loading course assignments...</p>
            )}

            {error && (
                <p className="lecturer-error">{error}</p>
            )}

            {!loading && !error && course && (
                <>
                    <header className="lecturer-course-page-header">
                        <p className="dashboard-label">COURSE MANAGEMENT</p>
                        <p className="lecturer-course-code">{course.code}</p>
                        <h1>{course.title}</h1>
                        <p>Manage assignments for this course.</p>
                    </header>

                    <section className="lecturer-assignments-section lecturer-enrollment-section">
                        <div className="lecturer-section-heading">
                            <h2>Enrollment Requests</h2>

                            <span className="lecturer-course-count">
                                {pendingEnrollments.length} pending
                            </span>
                        </div>

                        {enrollmentLoading ? (
                            <p>Loading enrollment requests...</p>
                        ) : enrollmentError ? (
                            <p className="lecturer-error">{enrollmentError}</p>
                        ) : pendingEnrollments.length === 0 ? (
                            <div className="lecturer-empty-state">
                                <h3>No pending requests</h3>
                                <p>There are no students waiting to join this course.</p>
                            </div>
                        ) : (
                            <div className="lecturer-enrollment-list">
                                {pendingEnrollments.map((enrollment) => (
                                    <article
                                        className="lecturer-enrollment-card"
                                        key={enrollment.id}
                                    >
                                        <div className="lecturer-enrollment-student">
                                            <h3>{enrollment.student_username}</h3>
                                            <p>Student enrollment request</p>
                                        </div>

                                        <div className="lecturer-enrollment-actions">
                                            <button
                                                type="button"
                                                className="approve-enrollment-button"
                                                onClick={() =>
                                                    handleEnrollmentAction(
                                                        enrollment.id,
                                                        'approve'
                                                    )
                                                }
                                                disabled={Boolean(enrollmentActionId)}
                                            >
                                                {enrollmentActionId === `${enrollment.id}-approve`
                                                    ? 'Approving...'
                                                    : 'Approve'}
                                            </button>

                                            <button
                                                type="button"
                                                className="reject-enrollment-button"
                                                onClick={() =>
                                                    handleEnrollmentAction(
                                                        enrollment.id,
                                                        'reject'
                                                    )
                                                }
                                                disabled={Boolean(enrollmentActionId)}
                                            >
                                                {enrollmentActionId === `${enrollment.id}-reject`
                                                    ? 'Rejecting...'
                                                    : 'Reject'}
                                            </button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}

                        {enrollmentSuccess && (
                            <p className="assignment-success">{enrollmentSuccess}</p>
                        )}
                    </section>

                    <section className="lecturer-assignments-section">

                        <div className="lecturer-section-heading">
                            <h2>Assignments</h2>

                            <span className="lecturer-course-count">
                                {assignments.length} assignments
                            </span>
                        </div>

                        {/* Create assignment form */}
                        <form
                            className="create-assignment-form"
                            onSubmit={handleCreateAssignment}
                        >
                            <h3>Create a New Assignment</h3>

                            <div className="assignment-form-group">
                                <label htmlFor="assignment-title">
                                    Assignment Title
                                </label>

                                <input
                                    id="assignment-title"
                                    type="text"
                                    placeholder="Enter assignment title"
                                    value={title}
                                    onChange={(event) => setTitle(event.target.value)}
                                    required
                                />
                            </div>

                            <div className="assignment-form-group">
                                <label htmlFor="assignment-due-date">
                                    Due Date
                                </label>

                                <input
                                    id="assignment-due-date"
                                    type="datetime-local"
                                    value={dueDate}
                                    onChange={(event) => setDueDate(event.target.value)}
                                />
                            </div>

                            {createError && (
                                <p className="lecturer-error">{createError}</p>
                            )}

                            {successMessage && (
                                <p className="assignment-success">
                                    {successMessage}
                                </p>
                            )}

                            <button
                                type="submit"
                                className="create-assignment-button"
                                disabled={creating}
                            >
                                {creating ? 'Creating...' : 'Create Assignment'}
                            </button>
                        </form>

                        {/* Existing assignments */}
                        {assignments.length === 0 ? (
                            <div className="lecturer-empty-state">
                                <h3>No assignments yet</h3>
                                <p>
                                    You haven't created any assignments for this course.
                                </p>
                            </div>
                        ) : (
                            <div className="lecturer-assignment-list">
                                {assignments.map((assignment) => (
                                    <article
                                        className="lecturer-assignment-card"
                                        key={assignment.id}
                                    >
                                        {editingAssignmentId === assignment.id ? (
                                            /* Edit assignment form */
                                            <form
                                                className="edit-assignment-form"
                                                onSubmit={(event) =>
                                                    handleUpdateAssignment(event, assignment.id)
                                                }
                                            >
                                                <h3>Edit Assignment</h3>

                                                <div className="assignment-form-group">
                                                    <label htmlFor={`edit-title-${assignment.id}`}>
                                                        Assignment Title
                                                    </label>

                                                    <input
                                                        id={`edit-title-${assignment.id}`}
                                                        type="text"
                                                        value={editTitle}
                                                        onChange={(event) =>
                                                            setEditTitle(event.target.value)
                                                        }
                                                        required
                                                    />
                                                </div>

                                                <div className="assignment-form-group">
                                                    <label htmlFor={`edit-date-${assignment.id}`}>
                                                        Due Date
                                                    </label>

                                                    <input
                                                        id={`edit-date-${assignment.id}`}
                                                        type="datetime-local"
                                                        value={editDueDate}
                                                        onChange={(event) =>
                                                            setEditDueDate(event.target.value)
                                                        }
                                                    />
                                                </div>

                                                {editError && (
                                                    <p className="lecturer-error">
                                                        {editError}
                                                    </p>
                                                )}

                                                <div className="edit-assignment-actions">
                                                    <button
                                                        type="submit"
                                                        className="save-assignment-button"
                                                        disabled={updating}
                                                    >
                                                        {updating ? 'Saving...' : 'Save Changes'}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="cancel-assignment-button"
                                                        onClick={handleCancelEdit}
                                                        disabled={updating}
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </form>
                                        ) : (
                                            /* Normal assignment card */
                                            <>
                                                <div>
                                                    <h3>{assignment.title}</h3>

                                                    <p>
                                                        {assignment.due_date
                                                            ? `Due: ${new Date(assignment.due_date).toLocaleString()}`
                                                            : 'No due date'}
                                                    </p>
                                                </div>

                                                <div className="assignment-card-actions">
                                                    <button
                                                        type="button"
                                                        className="edit-assignment-button"
                                                        onClick={() => handleEditClick(assignment)}
                                                        disabled={deletingAssignmentId === assignment.id}
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="delete-assignment-button"
                                                        onClick={() =>
                                                            handleDeleteAssignment(
                                                                assignment.id,
                                                                assignment.title
                                                            )
                                                        }
                                                        disabled={deletingAssignmentId === assignment.id}
                                                    >
                                                        {deletingAssignmentId === assignment.id
                                                            ? 'Deleting...'
                                                            : 'Delete'}
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </article>
                                ))}
                            </div>
                        )}

                        {deleteError && (
                            <p className="lecturer-error">{deleteError}</p>
                        )}

                        {editSuccessMessage && (
                            <p className="assignment-success">
                                {editSuccessMessage}
                            </p>
                        )}

                    </section>
                </>
            )}
        </div>
    )
}

export default LecturerCourseAssignments