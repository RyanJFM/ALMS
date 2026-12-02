import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getAssignments } from '../api/assignments'
import { downloadSubmission, getAssignmentSubmissions, gradeSubmission } from '../api/submissions'
import '../styles/assignment-workflow.css'

function LecturerAssignmentSubmissions() {
    const { assignmentId } = useParams()
    const { accessToken } = useAuth()
    const [assignment, setAssignment] = useState(null)
    const [rows, setRows] = useState([])
    const [filter, setFilter] = useState('all')
    const [grades, setGrades] = useState({})
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const [savingId, setSavingId] = useState(null)

    const load = useCallback(async () => {
        const [assignments, roster] = await Promise.all([
            getAssignments(accessToken), getAssignmentSubmissions(assignmentId, accessToken),
        ])
        const selected = assignments.find(item => String(item.id) === String(assignmentId))
        if (!selected) throw new Error('Assignment not found in your courses.')
        setAssignment(selected)
        setRows(roster)
        setGrades(Object.fromEntries(roster.filter(row => row.submitted).map(row => [row.id, {
            mark: row.mark ?? '', feedback: row.feedback ?? '',
        }])))
    }, [accessToken, assignmentId])

    useEffect(() => {
        let current = true
        Promise.resolve().then(load)
            .catch(err => { if (current) setError(err.message) })
            .finally(() => { if (current) setLoading(false) })
        return () => { current = false }
    }, [load])

    async function saveGrade(row) {
        const values = grades[row.id] || { mark: '', feedback: '' }
        setSavingId(row.id)
        setError('')
        setNotice('')
        try {
            await gradeSubmission(row.id, { mark: values.mark, feedback: values.feedback }, accessToken)
            await load()
            setNotice(`Grade saved for ${row.student_username}.`)
        } catch (err) {
            setError(err.message)
        } finally {
            setSavingId(null)
        }
    }

    const visibleRows = rows.filter(row => {
        if (filter === 'not_submitted') return !row.submitted
        if (filter === 'late') return row.is_late
        if (filter === 'graded') return row.status === 'graded'
        if (filter === 'submitted') return row.submitted
        return true
    })

    return <section className="workflow-page">
        <Link to={assignment ? `/lecturer/courses/${assignment.course}` : '/lecturer'} className="back-link">← Back to course</Link>
        {loading && <p className="dashboard-message">Loading submissions...</p>}
        {error && <p className="dashboard-error">{error}</p>}
        {!loading && assignment && !error && <>
            <header className="workflow-header">
                <p className="page-eyebrow">SUBMISSION MANAGEMENT</p>
                <h1>{assignment.title}</h1>
                <p>Maximum mark: {assignment.max_mark} · {rows.filter(row => row.submitted).length} submitted of {rows.length} enrolled students</p>
            </header>
            <section className="workflow-card">
                <label className="workflow-filter">Show
                    <select value={filter} onChange={event => setFilter(event.target.value)}>
                        <option value="all">All students</option>
                        <option value="not_submitted">Not submitted</option>
                        <option value="submitted">Submitted</option>
                        <option value="late">Late</option>
                        <option value="graded">Graded</option>
                    </select>
                </label>
                {visibleRows.length === 0 ? <p>No students match this filter.</p> : visibleRows.map(row => <article className="submission-row" key={row.student}>
                    <div className="submission-row-heading">
                        <div><h2>{row.student_username}</h2><p>{row.submitted ? `${row.status}${row.is_late ? ' · Late' : ''} · ${new Date(row.submitted_at).toLocaleString()}` : 'Not submitted'}</p></div>
                        {row.submitted && <button type="button" className="workflow-secondary" onClick={() => downloadSubmission(row.id, row.file_name, accessToken).catch(err => setError(err.message))}>Download {row.file_name}</button>}
                    </div>
                    {row.submitted && <form className="grade-form" onSubmit={event => { event.preventDefault(); saveGrade(row) }}>
                        <label>Mark / {assignment.max_mark}<input type="number" min="0" max={assignment.max_mark} step="0.01" required value={grades[row.id]?.mark ?? ''} onChange={event => setGrades(current => ({ ...current, [row.id]: { ...current[row.id], mark: event.target.value } }))} /></label>
                        <label>Feedback<textarea rows="2" value={grades[row.id]?.feedback ?? ''} onChange={event => setGrades(current => ({ ...current, [row.id]: { ...current[row.id], feedback: event.target.value } }))} /></label>
                        <button className="workflow-primary" disabled={savingId === row.id}>{savingId === row.id ? 'Saving...' : row.status === 'graded' ? 'Update grade' : 'Save grade'}</button>
                    </form>}
                </article>)}
                {notice && <p className="workflow-success">{notice}</p>}
            </section>
        </>}
    </section>
}

export default LecturerAssignmentSubmissions
