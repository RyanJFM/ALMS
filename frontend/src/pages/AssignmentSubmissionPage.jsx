import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getAssignments } from '../api/assignments'
import { downloadSubmission, getSubmissions, submitAssignment } from '../api/submissions'
import '../styles/assignment-workflow.css'

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024

function AssignmentSubmissionPage() {
    const { assignmentId } = useParams()
    const { accessToken } = useAuth()
    const [assignment, setAssignment] = useState(null)
    const [submission, setSubmission] = useState(null)
    const [file, setFile] = useState(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')

    const load = useCallback(async () => {
        const [assignments, submissions] = await Promise.all([
            getAssignments(accessToken), getSubmissions(accessToken),
        ])
        const selected = assignments.find(item => String(item.id) === String(assignmentId))
        if (!selected) throw new Error('Assignment not found in your approved courses.')
        setAssignment(selected)
        setSubmission(submissions.find(item => String(item.assignment_id) === String(assignmentId)) || null)
    }, [accessToken, assignmentId])

    useEffect(() => {
        let current = true
        Promise.resolve().then(load)
            .catch(err => { if (current) setError(err.message) })
            .finally(() => { if (current) setLoading(false) })
        return () => { current = false }
    }, [load])

    async function handleSubmit(event) {
        event.preventDefault()
        setError('')
        setMessage('')
        if (!file) return setError('Choose a file to submit.')
        if (file.size > MAX_UPLOAD_BYTES) return setError('The maximum upload size is 20 MB.')
        setSaving(true)
        try {
            await submitAssignment(assignmentId, file, accessToken)
            setFile(null)
            await load()
            setMessage('Your work was submitted successfully.')
        } catch (err) {
            setError(err.message)
        } finally {
            setSaving(false)
        }
    }

    const deadlinePassed = assignment?.due_date && new Date(assignment.due_date) < new Date()
    const canReplace = assignment && !submission?.mark &&
        (submission?.attempt_count || 0) < assignment.max_attempts
    const isLate = submission?.is_late || (deadlinePassed && !submission)

    return (
        <section className="workflow-page">
            <Link to={assignment ? `/student/courses/${assignment.course}` : '/student'} className="back-link">
                ← Back to course
            </Link>
            {loading && <p className="dashboard-message">Loading assignment...</p>}
            {error && <p className="dashboard-error">{error}</p>}
            {!loading && assignment && !error && <>
                <header className="workflow-header">
                    <p className="page-eyebrow">{assignment.course_title || 'ASSIGNMENT'}</p>
                    <h1>{assignment.title}</h1>
                    <p>{assignment.due_date ? `Due ${new Date(assignment.due_date).toLocaleString()}` : 'No deadline'}</p>
                    <p>Maximum mark: {assignment.max_mark}</p>
                </header>

                <section className="workflow-card">
                    <h2>Your submission</h2>
                    {submission ? <>
                        <p><strong>Status:</strong> {submission.status}{submission.is_late ? ' · Late' : ''}</p>
                        <p><strong>Submitted:</strong> {new Date(submission.submitted_at).toLocaleString()}</p>
                        <p><strong>Attempts:</strong> {submission.attempt_count} of {assignment.max_attempts}</p>
                        <button type="button" className="workflow-secondary" onClick={() => downloadSubmission(submission.id, submission.file_name, accessToken).catch(err => setError(err.message))}>
                            Download submitted file · {submission.file_name}
                        </button>
                        {submission.mark !== null && <div className="workflow-grade">
                            <h3>Grade: {submission.mark} / {submission.max_mark} ({submission.percentage}%)</h3>
                            <p>{submission.feedback || 'No written feedback provided.'}</p>
                        </div>}
                    </> : <p>No work has been submitted yet.</p>}

                    {isLate && assignment.allow_late_submissions && <p className="assignment-overdue">This submission will be marked late.</p>}
                    {isLate && !assignment.allow_late_submissions && <p className="assignment-overdue">The deadline has passed and late submissions are closed.</p>}
                    {canReplace && (!deadlinePassed || assignment.allow_late_submissions) && <form onSubmit={handleSubmit} className="workflow-form">
                        <label htmlFor="submission-file">{submission ? 'Replace your file' : 'Choose a file'}</label>
                        <input id="submission-file" type="file" accept=".pdf,.doc,.docx,.odt,.rtf,.txt,.zip,.ppt,.pptx,.xls,.xlsx,.csv,.png,.jpg,.jpeg" onChange={event => setFile(event.target.files?.[0] || null)} required />
                        <small>PDF, Office/OpenDocument, text, image, or ZIP · up to 20 MB</small>
                        <button className="workflow-primary" disabled={saving}>{saving ? 'Submitting...' : submission ? 'Replace submission' : 'Submit assignment'}</button>
                    </form>}
                    {submission && !canReplace && <p>Further submissions are closed.</p>}
                    {message && <p className="workflow-success">{message}</p>}
                </section>
            </>}
        </section>
    )
}

export default AssignmentSubmissionPage
