import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import BrandLogo from '../BrandLogo'

const iconShapes = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" /><path d="M4 16.5A2.5 2.5 0 0 1 6.5 14H20M8 7h8" /></>,
    grades: <><path d="M4 19V5m0 14h17" /><path d="m7 15 4-4 3 2 5-6" /></>,
    requests: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    users: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1z" /><path d="M16 5.5a3 3 0 0 1 0 5.8M18 14a5 5 0 0 1 3 4.6V20" /></>,
    assignment: <><path d="M7 3h8l4 4v14H7z" /><path d="M15 3v5h5M10 13h6M10 17h6" /></>,
    enrollment: <><circle cx="8" cy="8" r="3" /><path d="M2.5 20a5.5 5.5 0 0 1 11 0M15 8h6m-3-3 3 3-3 3" /></>,
    submission: <><path d="M7 3h8l4 4v14H7z" /><path d="M15 3v5h5M10 15l2 2 4-5" /></>,
    activity: <><path d="M3 12h4l2-6 4 12 2-6h6" /></>,
}

function SidebarIcon({ name }) {
    return <svg className="sidebar-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconShapes[name]}</svg>
}

function Sidebar({ isOpen, onClose }) {
    const { currentUser, logout } = useAuth()
    const location = useLocation()

    // Navigation items depend on the authenticated user's role.
    const navigation = {
        student: [
            {
                heading: 'LEARNING',
                items: [
                    { label: 'My Courses', path: '/student', icon: 'home' },
                    { label: 'Browse Courses', path: '/student/catalog', icon: 'book' },
                    { label: 'Grades & Feedback', path: '/student/grades', icon: 'grades' },
                ],
            },
        ],

        lecturer: [
            {
                heading: 'TEACHING',
                items: [
                    { label: 'My Courses', path: '/lecturer', icon: 'home' },
                    { label: 'Enrollment Requests', path: '/lecturer/enrollment-requests', icon: 'requests' },
                ],
            },
        ],

        admin: [
            {
                heading: 'ADMINISTRATION',
                items: [
                    { label: 'Dashboard', path: '/admin', icon: 'home' },
                    { label: 'User Management', path: '/admin/users', icon: 'users' },
                    { label: 'Course Management', path: '/admin/courses', icon: 'book' },
                    { label: 'Assignment Management', path: '/admin/assignments', icon: 'assignment' },
                    { label: 'Enrollment Management', path: '/admin/enrollments', icon: 'enrollment' },
                    { label: 'Submission Management', path: '/admin/submissions', icon: 'submission' },
                    { label: 'Grading Overview', path: '/admin/grades', icon: 'grades' },
                    { label: 'Activity Logs', path: '/admin/activities', icon: 'activity' },
                ],
            },
        ],
    }

    const sections = navigation[currentUser?.role] || []

    return (
        <aside className={`dashboard-sidebar ${isOpen ? 'sidebar-open' : ''}`}>

            {/* Brand */}
            <BrandLogo className="sidebar-brand" />

            {/* User information */}
            <div className="sidebar-user">
                <div className="sidebar-user-avatar">
                    {currentUser?.username?.charAt(0).toUpperCase()}
                </div>

                <div>
                    <p className="sidebar-username">
                        {currentUser?.username}
                    </p>
                    <p className="sidebar-role">
                        {currentUser?.role}
                    </p>
                </div>
            </div>

            {/* Role-specific navigation */}
            <nav className="sidebar-navigation">
                {sections.map((section) => (
                    <div className="sidebar-section" key={section.heading}>
                        <p className="sidebar-section-heading">
                            {section.heading}
                        </p>

                        {section.items.map((item) => (
                            <NavLink
                                key={item.label}
                                to={item.path}
                                end
                                className={({ isActive }) =>
                                    `sidebar-link ${isActive || (
                                        item.path === '/student' && location.pathname.startsWith('/student/courses/')
                                    ) || (
                                        item.path === '/lecturer' && location.pathname.startsWith('/lecturer/courses/')
                                    ) ? 'active' : ''}`
                                }
                                onClick={onClose}
                            >
                                <SidebarIcon name={item.icon} />
                                <span>{item.label}</span>
                            </NavLink>
                        ))}
                    </div>
                ))}
            </nav>

            {/* Logout */}
            <div className="sidebar-footer">
                <button
                    className="sidebar-logout"
                    onClick={logout}
                >
                    <span>Logout</span>
                    <span aria-hidden="true">↗</span>
                </button>
            </div>

        </aside>
    )
}

export default Sidebar
