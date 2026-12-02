import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getAdminDashboard } from '../api/admin'
import '../styles/admin-management.css'

const sections = [
    ['users', 'User Management', 'Manage student and lecturer accounts.'],
    ['courses', 'Course Management', 'Create courses and assign lecturers.'],
    ['assignments', 'Assignment Management', 'Manage assignments across ALMS.'],
    ['enrollments', 'Enrollment Management', 'Review requests and manage enrollment.'],
    ['submissions', 'Submission Management', 'Search and download student work.'],
    ['grades', 'Grading Overview', 'Review marks and feedback across courses.'],
    ['activities', 'Activity Logs', 'Review recorded system actions.'],
]

const labels = {
    students: 'Students', lecturers: 'Lecturers', courses: 'Courses',
    assignments: 'Assignments', enrollments: 'Enrollments',
    pending_enrollments: 'Pending requests', submissions: 'Submissions',
    ungraded_submissions: 'Awaiting grading',
}

function AdminDashboard() {
    const { accessToken } = useAuth()
    const [data, setData] = useState(null)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        getAdminDashboard(accessToken)
            .then(setData)
            .catch(err => setError(err.message))
            .finally(() => setLoading(false))
    }, [accessToken])

    return <section className="admin-page">
        <header className="admin-page-heading">
            <div><p className="page-eyebrow">PLATFORM OVERVIEW</p><h1>Admin Dashboard</h1><p>Academic activity and system management.</p></div>
        </header>
        {loading && <p className="dashboard-message">Loading dashboard...</p>}
        {error && <p className="dashboard-error">{error}</p>}
        {data && <>
            <div className="admin-stat-grid">
                {Object.entries(data.totals).map(([key, value]) => <article className="admin-stat-card" key={key}>
                    <span>{labels[key] || key}</span><strong>{value}</strong>
                </article>)}
                <article className="admin-stat-card"><span>Average awarded mark</span><strong>{data.grading_average ?? '—'}</strong></article>
            </div>
            <div className="admin-quick-links">
                {sections.map(([key, title, description]) => <Link to={`/admin/${key}`} className="admin-quick-card" key={key}>
                    <h2>{title}</h2><p>{description}</p><span>Open section →</span>
                </Link>)}
            </div>
            <div className="admin-overview-columns">
                <section className="admin-panel"><h2>Recent enrollment requests</h2>
                    {data.recent_enrollments.length ? data.recent_enrollments.map(item => <article className="admin-activity-item" key={item.id}>
                        <div><strong>{item.student_username}</strong><p>{item.course.code} · {item.course.title}</p></div>
                        <span className={`admin-status status-${item.status}`}>{item.status}</span>
                    </article>) : <p>No enrollment activity yet.</p>}
                    <Link to="/admin/enrollments">View all enrollments →</Link>
                </section>
                <section className="admin-panel"><h2>Recent system activity</h2>
                    {data.recent_activities.length ? data.recent_activities.map(item => <article className="admin-activity-item" key={item.id}>
                        <div><strong>{item.action.replaceAll('.', ' ')}</strong><p>{item.description || item.object_type}</p></div>
                        <small>{new Date(item.created_at).toLocaleString()}</small>
                    </article>) : <p>Activity will appear as changes are made.</p>}
                    <Link to="/admin/activities">View activity log →</Link>
                </section>
            </div>
        </>}
    </section>
}

export default AdminDashboard
