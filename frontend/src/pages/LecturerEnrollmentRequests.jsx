import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'

import {
    getEnrollments,
    approveEnrollment,
    rejectEnrollment
} from '../api/enrollments'

import '../styles/enrollment-requests.css'

function LecturerEnrollmentRequests() {
    const { accessToken } = useAuth()

    const [requests, setRequests] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [actionId, setActionId] = useState(null)

    // Fetch enrollment requests belonging to the lecturer.
    const loadRequests = useCallback(async () => {
        const enrollmentData = await getEnrollments(accessToken)

        const pendingRequests = enrollmentData.filter(
            enrollment => enrollment.status === 'pending'
        )

        setRequests(pendingRequests)
    }, [accessToken])

    useEffect(() => {
        async function fetchRequests() {
            try {
                await loadRequests()
            } catch (err) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        fetchRequests()
    }, [loadRequests])

    // Approve or reject an enrollment request.
    async function handleAction(enrollmentId, action) {
        setActionId(`${enrollmentId}-${action}`)
        setError('')
        setSuccess('')

        try {
            if (action === 'approve') {
                await approveEnrollment(enrollmentId, accessToken)
            } else {
                await rejectEnrollment(enrollmentId, accessToken)
            }

            await loadRequests()

            setSuccess(
                action === 'approve'
                    ? 'Enrollment request approved successfully.'
                    : 'Enrollment request rejected successfully.'
            )

        } catch (err) {
            setError(err.message)
        } finally {
            setActionId(null)
        }
    }

    return (
        <section className="dashboard-page">

            <div className="page-heading">
                <div>
                    <p className="page-eyebrow">STUDENT MANAGEMENT</p>
                    <h1>Enrollment Requests</h1>
                    <p>Review student requests to join your courses.</p>
                </div>

                {!loading && !error && (
                    <span className="course-count">
                        {requests.length}
                    </span>
                )}
            </div>

            {loading && (
                <p className="dashboard-message">
                    Loading enrollment requests...
                </p>
            )}

            {error && (
                <p className="dashboard-error">{error}</p>
            )}

            {success && (
                <p className="dashboard-message">{success}</p>
            )}

            {!loading && !error && requests.length === 0 && (
                <div className="lecturer-empty-state">
                    <h3>No pending requests</h3>
                    <p>
                        There are currently no students waiting
                        for enrollment approval.
                    </p>
                </div>
            )}

            {!loading && requests.length > 0 && (
                <div className="lecturer-enrollment-list">

                    {requests.map(enrollment => (
                        <article
                            className="lecturer-enrollment-card"
                            key={enrollment.id}
                        >

                            <div className="lecturer-enrollment-student">
                                <h3>{enrollment.student_username}</h3>

                                <p>
                                    {enrollment.course.code} — 
                                    {' '}{enrollment.course.title}
                                </p>
                            </div>

                            <div className="lecturer-enrollment-actions">

                                <button
                                    type="button"
                                    className="approve-enrollment-button"
                                    onClick={() =>
                                        handleAction(
                                            enrollment.id,
                                            'approve'
                                        )
                                    }
                                    disabled={Boolean(actionId)}
                                >
                                    {actionId === `${enrollment.id}-approve`
                                        ? 'Approving...'
                                        : 'Approve'}
                                </button>

                                <button
                                    type="button"
                                    className="reject-enrollment-button"
                                    onClick={() =>
                                        handleAction(
                                            enrollment.id,
                                            'reject'
                                        )
                                    }
                                    disabled={Boolean(actionId)}
                                >
                                    {actionId === `${enrollment.id}-reject`
                                        ? 'Rejecting...'
                                        : 'Reject'}
                                </button>

                            </div>

                        </article>
                    ))}

                </div>
            )}

        </section>
    )
}

export default LecturerEnrollmentRequests