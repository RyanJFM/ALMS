import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { adminRequest, downloadAdminSubmission } from '../api/admin'
import '../styles/admin-management.css'

const sectionTitles = {
    users: 'User Management', courses: 'Course Management',
    assignments: 'Assignment Management', enrollments: 'Enrollment Management',
    submissions: 'Submission Management', grades: 'Grading Overview',
    activities: 'Activity Logs',
}

const blankForms = {
    users: { username: '', email: '', first_name: '', last_name: '', role: 'student', password: '' },
    courses: { title: '', code: '', lecturer: '' },
    assignments: { title: '', course: '', due_date: '', max_mark: '100', max_attempts: '5', allow_late_submissions: true },
    enrollments: { student_id: '', course_id: '' },
}

function localDateValue(value) {
    if (!value) return ''
    const date = new Date(value)
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

function AdminManagementPage() {
    const { section } = useParams()
    const { accessToken } = useAuth()
    const [rows, setRows] = useState([])
    const [courses, setCourses] = useState([])
    const [assignments, setAssignments] = useState([])
    const [users, setUsers] = useState([])
    const [form, setForm] = useState(blankForms[section] || {})
    const [editing, setEditing] = useState(null)
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [roleFilter, setRoleFilter] = useState('all')
    const [courseFilter, setCourseFilter] = useState('all')
    const [lecturerFilter, setLecturerFilter] = useState('all')
    const [assignmentFilter, setAssignmentFilter] = useState('all')
    const [loadedSection, setLoadedSection] = useState(null)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')

    const loadSection = useCallback(async () => {
        let data
        if (section === 'users') {
            data = await adminRequest('/admin/users/', accessToken)
        } else if (section === 'courses') {
            const [courseList, lecturers] = await Promise.all([
                adminRequest('/courses/', accessToken),
                adminRequest('/admin/users/?role=lecturer', accessToken),
            ])
            data = courseList
            setUsers(lecturers)
        } else if (section === 'assignments') {
            const [assignmentList, courseList] = await Promise.all([
                adminRequest('/assignments/', accessToken),
                adminRequest('/courses/', accessToken),
            ])
            data = assignmentList
            setCourses(courseList)
        } else if (section === 'enrollments') {
            const [enrollmentList, courseList, studentList] = await Promise.all([
                adminRequest('/enrollments/', accessToken),
                adminRequest('/courses/', accessToken),
                adminRequest('/admin/users/?role=student&active=true', accessToken),
            ])
            data = enrollmentList
            setCourses(courseList)
            setUsers(studentList)
        } else if (section === 'submissions' || section === 'grades') {
            const [submissionList, courseList, assignmentList] = await Promise.all([
                adminRequest('/submissions/', accessToken),
                adminRequest('/courses/', accessToken),
                adminRequest('/assignments/', accessToken),
            ])
            data = submissionList
            setCourses(courseList)
            setAssignments(assignmentList)
        } else if (section === 'activities') {
            data = await adminRequest('/admin/activities/', accessToken)
        } else {
            throw new Error('Administrative section not found.')
        }
        setRows(data)
        setForm(blankForms[section] || {})
        setEditing(null)
        setSearch('')
        setStatusFilter('all')
        setRoleFilter('all')
        setCourseFilter('all')
        setLecturerFilter('all')
        setAssignmentFilter('all')
    }, [section, accessToken])

    useEffect(() => {
        let current = true
        Promise.resolve()
            .then(loadSection)
            .catch(err => { if (current) setError(err.message) })
            .finally(() => { if (current) setLoadedSection(section) })
        return () => { current = false }
    }, [loadSection, section])

    const loading = loadedSection !== section

    const filteredRows = useMemo(() => rows.filter(row => {
        const searchable = [
            row.username, row.email, row.first_name, row.last_name, row.role,
            row.title, row.code, row.course_title, row.course_code,
            row.assignment_title, row.student_username, row.student,
            row.description, row.action, row.status,
        ].filter(Boolean).join(' ').toLowerCase()
        if (search && !searchable.includes(search.toLowerCase())) return false
        if (section === 'users' && roleFilter !== 'all' && row.role !== roleFilter) return false
        if (section === 'courses' && lecturerFilter !== 'all' && String(row.lecturer) !== lecturerFilter) return false
        if (section === 'assignments' && courseFilter !== 'all' && String(row.course) !== courseFilter) return false
        if ((section === 'submissions' || section === 'grades') && courseFilter !== 'all' && row.course_code !== courseFilter) return false
        if ((section === 'submissions' || section === 'grades') && assignmentFilter !== 'all' && String(row.assignment_id) !== assignmentFilter) return false
        if (section === 'enrollments' && statusFilter !== 'all' && row.status !== statusFilter) return false
        if (section === 'submissions' && statusFilter !== 'all') {
            if (statusFilter === 'late' && !row.is_late) return false
            if (statusFilter === 'graded' && row.mark === null) return false
            if (statusFilter === 'ungraded' && row.mark !== null) return false
        }
        if (section === 'grades' && statusFilter !== 'all') {
            if (statusFilter === 'graded' && row.mark === null) return false
            if (statusFilter === 'ungraded' && row.mark !== null) return false
        }
        return true
    }), [rows, search, statusFilter, roleFilter, courseFilter, lecturerFilter, assignmentFilter, section])

    function beginEdit(row) {
        setEditing(row)
        if (section === 'users') {
            setForm({ first_name: row.first_name || '', last_name: row.last_name || '', email: row.email || '', is_active: row.is_active })
        } else if (section === 'courses') {
            setForm({ title: row.title, code: row.code, lecturer: String(row.lecturer) })
        } else if (section === 'assignments') {
            setForm({
                title: row.title, course: String(row.course), due_date: localDateValue(row.due_date),
                max_mark: String(row.max_mark), max_attempts: String(row.max_attempts),
                allow_late_submissions: row.allow_late_submissions,
            })
        }
        setNotice('')
        setError('')
    }

    async function handleSave(event) {
        event.preventDefault()
        setSaving(true)
        setError('')
        setNotice('')
        try {
            let path = ''
            let data = { ...form }
            if (section === 'users') {
                path = `/admin/users/${editing ? `${editing.id}/` : ''}`
                if (!data.password) delete data.password
                if (editing) delete data.password
            } else if (section === 'courses') {
                path = `/courses/${editing ? `${editing.id}/` : ''}`
                data.lecturer = Number(data.lecturer)
            } else if (section === 'assignments') {
                path = `/assignments/${editing ? `${editing.id}/` : ''}`
                data.course = Number(data.course)
                data.max_attempts = Number(data.max_attempts)
                data.due_date = data.due_date ? new Date(data.due_date).toISOString() : null
            } else if (section === 'enrollments') {
                path = '/enrollments/assign/'
                data.student_id = Number(data.student_id)
                data.course_id = Number(data.course_id)
            }
            await adminRequest(path, accessToken, {
                method: editing ? 'PATCH' : 'POST', data,
            })
            setNotice(editing ? 'Changes saved.' : 'Record created.')
            setEditing(null)
            setForm(blankForms[section] || {})
            await loadSection()
        } catch (err) {
            setError(err.message)
        } finally {
            setSaving(false)
        }
    }

    async function deactivateUser(user) {
        const confirmed = window.confirm(`Deactivate ${user.username}? Their academic records will be retained.`)
        if (!confirmed) return
        try {
            await adminRequest(`/admin/users/${user.id}/`, accessToken, { method: 'DELETE' })
            setNotice(`${user.username} was deactivated.`)
            await loadSection()
        } catch (err) { setError(err.message) }
    }

    async function permanentlyDeleteUser(user) {
        const confirmed = window.confirm(`Permanently delete ${user.username}? This cannot be undone.`)
        if (!confirmed) return
        try {
            await adminRequest(`/admin/users/${user.id}/?permanent=true`, accessToken, { method: 'DELETE' })
            setNotice(`${user.username} was permanently deleted.`)
            await loadSection()
        } catch (err) { setError(err.message) }
    }

    async function deleteRecord(row) {
        const label = section === 'courses' ? `${row.code}: ${row.title}` : row.title
        const warning = section === 'courses'
            ? `Delete ${label}? This permanently removes its assignments, submissions, and enrollments.`
            : `Delete ${label}? This permanently removes related submissions and grades.`
        if (!window.confirm(warning)) return
        const path = section === 'courses' ? `/courses/${row.id}/` : `/assignments/${row.id}/`
        try {
            await adminRequest(path, accessToken, { method: 'DELETE' })
            setNotice('Record deleted.')
            await loadSection()
        } catch (err) { setError(err.message) }
    }

    async function changeEnrollmentStatus(enrollment, nextStatus) {
        try {
            await adminRequest(`/enrollments/${enrollment.id}/set-status/`, accessToken, {
                method: 'POST', data: { status: nextStatus },
            })
            setNotice(`Enrollment changed to ${nextStatus}.`)
            await loadSection()
        } catch (err) { setError(err.message) }
    }

    async function download(row) {
        try { await downloadAdminSubmission(row, accessToken) }
        catch (err) { setError(err.message) }
    }

    const showForm = ['users', 'courses', 'assignments', 'enrollments'].includes(section)
    const isReadOnly = ['submissions', 'grades', 'activities'].includes(section)

    return <section className="admin-page">
        <div className="admin-page-heading">
            <div><p className="page-eyebrow">ADMINISTRATION</p><h1>{sectionTitles[section] || 'Admin Management'}</h1></div>
            <Link className="admin-back-link" to="/admin">← Dashboard</Link>
        </div>
        {error && <p className="dashboard-error">{error}</p>}
        {notice && <p className="admin-success">{notice}</p>}
        {showForm && <form className="admin-form" onSubmit={handleSave}>
            <h2>{editing ? `Edit ${section.slice(0, -1)}` : section === 'enrollments' ? 'Manually enroll a student' : `Create ${section.slice(0, -1)}`}</h2>
            {section === 'users' && <>
                {!editing && <>
                    <label>Username<input value={form.username || ''} onChange={e => setForm({ ...form, username: e.target.value })} required /></label>
                    <label>Role<select value={form.role || 'student'} onChange={e => setForm({ ...form, role: e.target.value })}><option value="student">Student</option><option value="lecturer">Lecturer</option></select></label>
                    <label>Temporary password<input type="password" minLength="8" autoComplete="new-password" value={form.password || ''} onChange={e => setForm({ ...form, password: e.target.value })} required /></label>
                </>}
                <label>Email<input type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
                <label>First name<input value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} /></label>
                <label>Last name<input value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} /></label>
                {editing && <label className="admin-checkbox"><input type="checkbox" checked={Boolean(form.is_active)} onChange={e => setForm({ ...form, is_active: e.target.checked })} /> Account active</label>}
            </>}
            {section === 'courses' && <>
                <label>Course title<input value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} required /></label>
                <label>Course code<input value={form.code || ''} onChange={e => setForm({ ...form, code: e.target.value })} required /></label>
                <label>Lecturer<select value={form.lecturer || ''} onChange={e => setForm({ ...form, lecturer: e.target.value })} required><option value="">Choose a lecturer</option>{users.filter(user => user.is_active).map(user => <option value={user.id} key={user.id}>{user.username}</option>)}</select></label>
            </>}
            {section === 'assignments' && <>
                <label>Title<input value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} required /></label>
                <label>Course<select value={form.course || ''} onChange={e => setForm({ ...form, course: e.target.value })} required><option value="">Choose a course</option>{courses.map(course => <option value={course.id} key={course.id}>{course.code} · {course.title}</option>)}</select></label>
                <label>Due date<input type="datetime-local" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value })} /></label>
                <label>Maximum mark<input type="number" min="0.01" step="0.01" value={form.max_mark || ''} onChange={e => setForm({ ...form, max_mark: e.target.value })} required /></label>
                <label>Maximum attempts<input type="number" min="1" max="20" value={form.max_attempts || ''} onChange={e => setForm({ ...form, max_attempts: e.target.value })} required /></label>
                <label className="admin-checkbox"><input type="checkbox" checked={Boolean(form.allow_late_submissions)} onChange={e => setForm({ ...form, allow_late_submissions: e.target.checked })} /> Allow late submissions</label>
            </>}
            {section === 'enrollments' && <>
                <label>Student<select value={form.student_id || ''} onChange={e => setForm({ ...form, student_id: e.target.value })} required><option value="">Choose a student</option>{users.map(user => <option value={user.id} key={user.id}>{user.username}</option>)}</select></label>
                <label>Course<select value={form.course_id || ''} onChange={e => setForm({ ...form, course_id: e.target.value })} required><option value="">Choose a course</option>{courses.map(course => <option value={course.id} key={course.id}>{course.code} · {course.title}</option>)}</select></label>
            </>}
            <div className="admin-form-actions"><button className="workflow-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : section === 'enrollments' ? 'Enroll student' : 'Create'}</button>{editing && <button type="button" className="workflow-secondary" onClick={() => { setEditing(null); setForm(blankForms[section]) }}>Cancel</button>}</div>
        </form>}

        <div className="admin-list-toolbar">
            <input type="search" placeholder="Search records..." value={search} onChange={e => setSearch(e.target.value)} />
            {section === 'users' && <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}><option value="all">All roles</option><option value="student">Students</option><option value="lecturer">Lecturers</option><option value="admin">Admins</option></select>}
            {section === 'courses' && <select value={lecturerFilter} onChange={e => setLecturerFilter(e.target.value)}><option value="all">All lecturers</option>{users.map(user => <option value={user.id} key={user.id}>{user.username}</option>)}</select>}
            {section === 'assignments' && <select value={courseFilter} onChange={e => setCourseFilter(e.target.value)}><option value="all">All courses</option>{courses.map(course => <option value={course.id} key={course.id}>{course.code}</option>)}</select>}
            {(section === 'submissions' || section === 'grades') && <>
                <select value={courseFilter} onChange={e => setCourseFilter(e.target.value)}><option value="all">All courses</option>{courses.map(course => <option value={course.code} key={course.id}>{course.code}</option>)}</select>
                <select value={assignmentFilter} onChange={e => setAssignmentFilter(e.target.value)}><option value="all">All assignments</option>{assignments.map(item => <option value={item.id} key={item.id}>{item.title}</option>)}</select>
            </>}
            {section === 'enrollments' && <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected / cancelled</option></select>}
            {(section === 'submissions' || section === 'grades') && <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="ungraded">Awaiting grading</option><option value="graded">Graded</option>{section === 'submissions' && <option value="late">Late</option>}</select>}
        </div>
        {loading ? <p className="dashboard-message">Loading records...</p> : filteredRows.length === 0 ? <div className="admin-panel"><p>No matching records.</p></div> : <div className="admin-record-list">
            {filteredRows.map(row => <article className="admin-record-card" key={row.id}>
                {section === 'users' && <>
                    <div><h2>{row.first_name || row.last_name ? `${row.first_name} ${row.last_name}`.trim() : row.username}</h2><p>{row.username} · {row.email || 'No email'} · {row.role}</p><p>{row.course_count} courses · {row.enrollment_count} enrollments · {row.submission_count} submissions</p><span className={`admin-status ${row.is_active ? 'status-approved' : 'status-rejected'}`}>{row.is_active ? 'Active' : 'Inactive'}</span></div>
                    <div className="admin-actions"><button className="admin-button" onClick={() => beginEdit(row)}>Details / edit</button><button className="admin-button danger" onClick={() => deactivateUser(row)} disabled={!row.is_active}>Deactivate</button>{row.role !== 'admin' && row.course_count === 0 && row.enrollment_count === 0 && row.submission_count === 0 && <button className="admin-button danger" onClick={() => permanentlyDeleteUser(row)}>Delete permanently</button>}</div>
                </>}
                {section === 'courses' && <>
                    <div><h2>{row.title}</h2><p>{row.code} · Lecturer: {row.lecturer_name || users.find(user => user.id === row.lecturer)?.username || 'Unassigned'}</p></div>
                    <div className="admin-actions"><button className="admin-button" onClick={() => beginEdit(row)}>Edit</button><button className="admin-button danger" onClick={() => deleteRecord(row)}>Delete</button></div>
                </>}
                {section === 'assignments' && <>
                    <div><h2>{row.title}</h2><p>{row.course_code} · {row.course_title} · Lecturer: {row.lecturer_name} · Due {row.due_date ? new Date(row.due_date).toLocaleString() : 'no deadline'} · Max {row.max_mark}</p></div>
                    <div className="admin-actions"><button className="admin-button" onClick={() => beginEdit(row)}>Edit</button><button className="admin-button danger" onClick={() => deleteRecord(row)}>Delete</button></div>
                </>}
                {section === 'enrollments' && <>
                    <div><h2>{row.student_username}</h2><p>{row.course.code} · {row.course.title} · Reviewed {row.reviewed_by ? `by user ${row.reviewed_by}` : 'not yet'}</p><span className={`admin-status status-${row.status}`}>{row.status}</span></div>
                    <div className="admin-actions"><button className="admin-button" onClick={() => changeEnrollmentStatus(row, 'approved')}>Approve</button><button className="admin-button" onClick={() => changeEnrollmentStatus(row, 'pending')}>Set pending</button><button className="admin-button danger" onClick={() => changeEnrollmentStatus(row, 'rejected')}>Reject / cancel</button></div>
                </>}
                {(section === 'submissions' || section === 'grades') && <>
                    <div><h2>{row.assignment_title}</h2><p>{row.student_username} · {row.course_code} · Submitted {new Date(row.submitted_at).toLocaleString()}</p><p>Status: {row.mark === null ? 'Awaiting grading' : 'Graded'}{row.is_late ? ' · Late' : ''}{row.mark !== null ? ` · ${row.mark} / ${row.max_mark} (${row.percentage}%)` : ''}</p>{row.feedback && <p>Feedback: {row.feedback}</p>}</div>
                    <button className="admin-button" onClick={() => download(row)}>Download {row.file_name}</button>
                </>}
                {section === 'activities' && <>
                    <div><h2>{row.action.replaceAll('.', ' ')}</h2><p>{row.description || `${row.object_type} ${row.object_id}`}</p><small>{row.actor_username} · {new Date(row.created_at).toLocaleString()}</small></div>
                </>}
            </article>)}
        </div>}
        {isReadOnly && section === 'grades' && <p className="admin-note">Grades are shown read-only. Lecturer grade changes are preserved in the activity log.</p>}
    </section>
}

export default AdminManagementPage
