import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getSubmissions } from '../api/submissions'
import '../styles/assignment-workflow.css'

function StudentGrades() {
    const { accessToken } = useAuth()
    const [submissions, setSubmissions] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        getSubmissions(accessToken)
            .then(setSubmissions)
            .catch(err => setError(err.message))
            .finally(() => setLoading(false))
    }, [accessToken])

    const graded = submissions.filter(item => item.mark !== null)
    const pending = submissions.filter(item => item.mark === null)

    return <section className="workflow-page">
        <header className="workflow-header">
            <p className="page-eyebrow">YOUR RESULTS</p>
            <h1>Grades &amp; Feedback</h1>
            <p>See marks and lecturer feedback across your courses.</p>
        </header>
        {loading && <p className="dashboard-message">Loading grades...</p>}
        {error && <p className="dashboard-error">{error}</p>}
        {!loading && !error && <>
            <section className="workflow-card">
                <h2>Awaiting grading ({pending.length})</h2>
                {pending.length === 0 ? <p>Nothing is awaiting grading.</p> : pending.map(item => <article className="grade-row" key={item.id}>
                    <div><h3>{item.assignment_title}</h3><p>{item.course_code} · Submitted {new Date(item.submitted_at).toLocaleDateString()}</p></div>
                    <span>{item.is_late ? 'Submitted late' : 'Submitted'}</span>
                </article>)}
            </section>
            <section className="workflow-card">
                <h2>Graded assignments ({graded.length})</h2>
                {graded.length === 0 ? <p>Your graded work will appear here.</p> : graded.map(item => <article className="grade-row" key={item.id}>
                    <div><h3>{item.assignment_title}</h3><p>{item.course_code}</p><p>{item.feedback || 'No written feedback provided.'}</p></div>
                    <strong>{item.mark} / {item.max_mark}<small>{item.percentage}%</small></strong>
                </article>)}
            </section>
            <Link className="back-link" to="/student">← Back to My Courses</Link>
        </>}
    </section>
}

export default StudentGrades
