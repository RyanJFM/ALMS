import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getCourses } from '../api/courses'
import {
    getAssignments,
    createAssignment,
    updateAssignment,
    deleteAssignment
} from '../api/assignments'
import '../styles/lecturer-course-assignments.css'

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

    // Store assignment form values.
    const [title, setTitle] = useState('')
    const [dueDate, setDueDate] = useState('')
    const [maxMark, setMaxMark] = useState('100')
    const [allowLate, setAllowLate] = useState(true)
    const [maxAttempts, setMaxAttempts] = useState('5')

    // Track assignment creation.
    const [creating, setCreating] = useState(false)
    const [createError, setCreateError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    // Track which assignment is currently being edited.
    const [editingAssignmentId, setEditingAssignmentId] = useState(null)

    // Store the values for the edit form.
    const [editTitle, setEditTitle] = useState('')
    const [editDueDate, setEditDueDate] = useState('')
    const [editMaxMark, setEditMaxMark] = useState('100')
    const [editAllowLate, setEditAllowLate] = useState(true)
    const [editMaxAttempts, setEditMaxAttempts] = useState('5')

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

    useEffect(() => {
        async function loadCourseAssignments() {
            try {
                // Fetch the lecturer's courses and accessible assignments.
                const [courseData, assignmentData] = await Promise.all([
                    getCourses(accessToken),
                    getAssignments(accessToken)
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

            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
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
                    max_mark: maxMark,
                    allow_late_submissions: allowLate,
                    max_attempts: Number(maxAttempts),
                },
                accessToken
            )

            // Clear the form.
            setTitle('')
            setDueDate('')
            setMaxMark('100')
            setAllowLate(true)
            setMaxAttempts('5')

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
        setEditMaxMark(String(assignment.max_mark ?? 100))
        setEditAllowLate(assignment.allow_late_submissions ?? true)
        setEditMaxAttempts(String(assignment.max_attempts ?? 5))

        setEditError('')
        setEditSuccessMessage('')
    }

    // Cancel editing and close the edit form.
    function handleCancelEdit() {
        setEditingAssignmentId(null)
        setEditTitle('')
        setEditDueDate('')
        setEditMaxMark('100')
        setEditMaxAttempts('5')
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
                    max_mark: editMaxMark,
                    allow_late_submissions: editAllowLate,
                    max_attempts: Number(editMaxAttempts),
                },
                accessToken
            )

            // Close the edit form.
            setEditingAssignmentId(null)
            setEditTitle('')
            setEditDueDate('')
            setEditMaxMark('100')
            setEditMaxAttempts('5')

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

            {loading && (
                <p>Loading course assignments...</p>
            )}

            {error && (
                <p className="lecturer-error">{error}</p>
            )}

            {!loading && !error && course && (
                <>
                    <header className="lecturer-course-page-header">
                        <Link to="/lecturer" className="lecturer-back-link">
                            Back to My Courses
                        </Link>
                        <p className="dashboard-label">COURSE MANAGEMENT</p>
                        <div className="lecturer-course-title">
                            <h1>{course.title}</h1>
                            <span className="lecturer-course-code">{course.code}</span>
                        </div>
                    </header>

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

                            <div className="assignment-form-group">
                                <label htmlFor="assignment-max-mark">Maximum Mark</label>
                                <input id="assignment-max-mark" type="number" min="0.01" step="0.01" value={maxMark} onChange={event => setMaxMark(event.target.value)} required />
                            </div>
                            <div className="assignment-form-group">
                                <label htmlFor="assignment-attempts">Maximum Attempts</label>
                                <input id="assignment-attempts" type="number" min="1" max="20" value={maxAttempts} onChange={event => setMaxAttempts(event.target.value)} required />
                            </div>
                            <label className="assignment-policy-option">
                                <input type="checkbox" checked={allowLate} onChange={event => setAllowLate(event.target.checked)} />
                                Allow late submissions
                            </label>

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

                                                <div className="assignment-form-group">
                                                    <label htmlFor={`edit-mark-${assignment.id}`}>Maximum Mark</label>
                                                    <input id={`edit-mark-${assignment.id}`} type="number" min="0.01" step="0.01" value={editMaxMark} onChange={event => setEditMaxMark(event.target.value)} required />
                                                </div>
                                                <div className="assignment-form-group">
                                                    <label htmlFor={`edit-attempts-${assignment.id}`}>Maximum Attempts</label>
                                                    <input id={`edit-attempts-${assignment.id}`} type="number" min="1" max="20" value={editMaxAttempts} onChange={event => setEditMaxAttempts(event.target.value)} required />
                                                </div>
                                                <label className="assignment-policy-option">
                                                    <input type="checkbox" checked={editAllowLate} onChange={event => setEditAllowLate(event.target.checked)} />
                                                    Allow late submissions
                                                </label>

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
                                                    <p>Maximum mark: {assignment.max_mark} · {assignment.max_attempts} attempts</p>
                                                    <p>{assignment.allow_late_submissions ? 'Late work accepted' : 'Late work closed'}</p>
                                                </div>

                                                <div className="assignment-card-actions">
                                                    <Link to={`/lecturer/assignments/${assignment.id}/submissions`} className="edit-assignment-button">Submissions &amp; Grades</Link>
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
