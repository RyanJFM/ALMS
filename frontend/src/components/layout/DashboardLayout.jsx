import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Sidebar from './Sidebar'
import '../../styles/dashboard.css'

function DashboardLayout() {
    const { currentUser } = useAuth()
    const [sidebarOpen, setSidebarOpen] = useState(false)
    return (
        <div className="dashboard-layout">

            {/* Mobile sidebar overlay */}
            {sidebarOpen && (
                <button
                    className="sidebar-overlay"
                    aria-label="Close navigation"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            <main className="dashboard-main">

                {/* Top navigation bar */}
                <header className="dashboard-topbar">
                    <button
                        className="mobile-menu-button"
                        onClick={() => setSidebarOpen(true)}
                        aria-label="Open navigation"
                    >
                        ☰
                    </button>

                    <div className="topbar-user">
                        <span className="topbar-greeting">
                            {currentUser?.username}
                        </span>

                        <span className="topbar-role">
                            {currentUser?.role}
                        </span>

                        <span className="user-avatar">
                            {currentUser?.username?.charAt(0).toUpperCase()}
                        </span>
                    </div>
                </header>

                {/* Current page is rendered here */}
                <div className="dashboard-content">
                    <Outlet />
                </div>

            </main>
        </div>
    )
}

export default DashboardLayout
