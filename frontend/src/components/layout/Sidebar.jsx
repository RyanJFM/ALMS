import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

function Sidebar({ isOpen, onClose }) {
    const { currentUser, logout } = useAuth()

    // Navigation items depend on the authenticated user's role.
    const navigation = {
        student: [
            {
                heading: 'LEARNING',
                items: [
                    { label: 'My Courses', path: '/student' },
                    { label: 'Browse Courses', path: '/student/catalog' },
                    { label: 'Grades & Feedback', path: '/student/grades' },
                ],
            },
        ],

        lecturer: [
            {
                heading: 'TEACHING',
                items: [
                    { label: 'My Courses', path: '/lecturer' },
                    { label: 'Enrollment Requests', path: '/lecturer/enrollment-requests' },
                ],
            },
        ],

        admin: [
            {
                heading: 'ADMINISTRATION',
                items: [
                    { label: 'Dashboard', path: '/admin' },
                    { label: 'User Management', path: '/admin/users' },
                    { label: 'Course Management', path: '/admin/courses' },
                    { label: 'Assignment Management', path: '/admin/assignments' },
                    { label: 'Enrollment Management', path: '/admin/enrollments' },
                    { label: 'Submission Management', path: '/admin/submissions' },
                    { label: 'Grading Overview', path: '/admin/grades' },
                    { label: 'Activity Logs', path: '/admin/activities' },
                ],
            },
        ],
    }

    const sections = navigation[currentUser?.role] || []

    return (
        <aside className={`dashboard-sidebar ${isOpen ? 'sidebar-open' : ''}`}>

            {/* Brand */}
            <div className="sidebar-brand">
                <div className="sidebar-brand-mark">A</div>
                <span>ALMS</span>
            </div>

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
                                    `sidebar-link ${isActive ? 'active' : ''}`
                                }
                                onClick={onClose}
                            >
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
