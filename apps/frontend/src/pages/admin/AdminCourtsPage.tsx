
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  createCourt,
  getAdminCourts,
  updateCourt,
  deactivateCourt,
} from '../../services/court.service'
import type {
  Court,
  CreateCourtPayload,
} from '../../types/court'
import { formatCurrency } from '../../utils/currency'

interface Pagination {
  total: number
  page: number
  limit: number
  totalPages: number
}

const initialFormData: CreateCourtPayload = {
  name: '',
  sportType: 'TENNIS',
  hourlyPrice: 0,
  currency: 'USD',
  openingTime: '08:00',
  closingTime: '23:00',
  timeZone: 'Africa/Lagos',
}

function AdminCourtsPage() {
  const [courts, setCourts] = useState<Court[]>([])

  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const [formData, setFormData] =
    useState<CreateCourtPayload>(initialFormData)

  const [editingCourtId, setEditingCourtId] = useState<string | null>(null)

  const [deactivatingId, setDeactivatingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')

  // Fetch courts
  useEffect(() => {
    let cancelled = false

    const fetchCourts = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await getAdminCourts(
          pagination.page,
          pagination.limit,
        )

        if (!cancelled) {
          setCourts(response.courts)
          setPagination(response.pagination)
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load courts. Please try again.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchCourts()

    return () => {
      cancelled = true
    }
  }, [pagination.page, pagination.limit])

  // Handle form inputs
  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target

    setFormData((prev) => ({
      ...prev,
      [name]: name === 'hourlyPrice' ? Number(value) : value,
    }))
  }

  // Open form for editing
  const handleEditCourt = (court: Court) => {
    setEditingCourtId(court.id)

    setFormData({
      name: court.name,
      sportType: court.sportType,
      hourlyPrice: Number(court.hourlyPrice),
      currency: court.currency,
      openingTime: court.openingTime.slice(0, 5),
      closingTime: court.closingTime.slice(0, 5),
      timeZone: court.timeZone,
    })

    setShowCreateForm(true)
    setFormError('')
  }

  // Create or update court
  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    try {
      setSaving(true)
      setFormError('')

      if (editingCourtId) {
        const updatedCourt = await updateCourt(
          editingCourtId,
          formData,
        )

        setCourts((prev) =>
          prev.map((court) =>
            court.id === editingCourtId ? updatedCourt : court,
          ),
        )
      } else {
        await createCourt(formData)

        const response = await getAdminCourts(1, pagination.limit)

        setCourts(response.courts)
        setPagination(response.pagination)
      }

      setFormData({ ...initialFormData })
      setEditingCourtId(null)
      setShowCreateForm(false)
    } catch {
      setFormError(
        editingCourtId
          ? 'Unable to update court. Please check your details and try again.'
          : 'Unable to create court. Please check your details and try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  // Deactivate court
  const handleDeactivateCourt = async (court: Court) => {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate ${court.name}?`,
    )

    if (!confirmed) return

    try {
      setDeactivatingId(court.id)
      setActionError('')

      const updatedCourt = await deactivateCourt(court.id)

      setCourts((prev) =>
        prev.map((item) =>
          item.id === court.id ? updatedCourt : item,
        ),
      )
    } catch {
      setActionError(
        'Unable to deactivate this court. Please try again.',
      )
    } finally {
      setDeactivatingId(null)
    }
  }

  // Close and reset form
  const handleCloseForm = () => {
    setShowCreateForm(false)
    setEditingCourtId(null)
    setFormData({ ...initialFormData })
    setFormError('')
  }

  return (
    <main className="admin-courts-page">
      <Link className="admin-dashboard-link" to="/admin/dashboard">Back to dashboard</Link>
      <div className="admin-courts-header">
        <div>
          <h1>Manage Courts</h1>
          <p>View and manage all sports facilities.</p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showCreateForm) {
              handleCloseForm()
            } else {
              setShowCreateForm(true)
              setEditingCourtId(null)
              setFormData({ ...initialFormData })
              setFormError('')
            }
          }}
        >
          {showCreateForm ? 'Close Form' : 'Add Court'}
        </button>
      </div>

      {/* Create / Edit Form */}
      {showCreateForm && (
        <form onSubmit={handleSubmit} className="court-form">
          <h2>{editingCourtId ? 'Update Court' : 'Create Court'}</h2>

          {formError && <p className="form-error">{formError}</p>}

          <label>
            Court Name
            <input
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="e.g. Tennis Court 2"
              maxLength={100}
              required
            />
          </label>

          <label>
            Sport Type
            <select
              name="sportType"
              value={formData.sportType}
              onChange={handleInputChange}
              required
            >
              <option value="TENNIS">Tennis</option>
              <option value="PADEL">Padel</option>
              <option value="BADMINTON">Badminton</option>
            </select>
          </label>

          <label>
            Hourly Price
            <input
              type="number"
              name="hourlyPrice"
              value={formData.hourlyPrice || ''}
              onChange={handleInputChange}
              min="0.01"
              step="0.01"
              required
            />
          </label>

          <label>
            Currency
            <select
              name="currency"
              value={formData.currency}
              onChange={handleInputChange}
              required
            >
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="NGN">NGN</option>
            </select>
          </label>
          <label>
            Opening Time
            <input
              type="time"
              name="openingTime"
              value={formData.openingTime}
              onChange={handleInputChange}
              required
            />
          </label>

          <label>
            Closing Time
            <input
              type="time"
              name="closingTime"
              value={formData.closingTime}
              onChange={handleInputChange}
              required
            />
          </label>

          <label>
            Timezone
            <input
              name="timeZone"
              value={formData.timeZone}
              onChange={handleInputChange}
              placeholder="e.g. Africa/Lagos"
              required
            />
          </label>

          <button type="submit" disabled={saving}>
            {saving
              ? editingCourtId
                ? 'Updating...'
                : 'Creating...'
              : editingCourtId
                ? 'Update Court'
                : 'Create Court'}
          </button>
        </form>
      )}

      {actionError && <p className="form-error">{actionError}</p>}

      {/* Courts List */}
      {loading ? (
        <p>Loading courts...</p>
      ) : error ? (
        <p>{error}</p>
      ) : courts.length === 0 ? (
        <div className="empty-courts">
          <h2>No courts found</h2>
          <p>There are no courts available yet.</p>
        </div>
      ) : (
        <div className="courts-list">
          {courts.map((court) => (
            <div className="court-card" key={court.id}>
              <div className="court-card-header">
                <div>
                  <h3>{court.name}</h3>
                  <p>{court.sportType}</p>
                </div>

                <span
                  className={`court-status ${court.status.toLowerCase()}`}
                >
                  {court.status}
                </span>
              </div>

              <div className="court-details">
                <div>
                  <span>Hourly Price</span>
                  <p>{formatCurrency(Number(court.hourlyPrice), court.currency)}</p>
                </div>

                <div>
                  <span>Opening Hours</span>
                  <p>
                    {court.openingTime.slice(0, 5)} -{' '}
                    {court.closingTime.slice(0, 5)}
                  </p>
                </div>

                <div>
                  <span>Timezone</span>
                  <p>{court.timeZone}</p>
                </div>
              </div>

              {/* Court Actions */}
              <div className="court-actions">
                <button
                  type="button"
                  onClick={() => handleEditCourt(court)}
                  className="edit-button"
                >
                  Edit
                </button>

                {court.status === 'ACTIVE' && (
                  <button
                    type="button"
                    onClick={() => handleDeactivateCourt(court)}
                    disabled={deactivatingId === court.id}
                    className="deactivate-button"
                  >
                    {deactivatingId === court.id
                      ? 'Deactivating...'
                      : 'Deactivate'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && !error && pagination.totalPages > 1 && (
        <div className="pagination">
          <button
            disabled={pagination.page === 1}
            onClick={() =>
              setPagination((prev) => ({
                ...prev,
                page: prev.page - 1,
              }))
            }
          >
            Previous
          </button>

          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>

          <button
            disabled={pagination.page >= pagination.totalPages}
            onClick={() =>
              setPagination((prev) => ({
                ...prev,
                page: prev.page + 1,
              }))
            }
          >
            Next
          </button>
        </div>
      )}
    </main>
  )
}

export default AdminCourtsPage
