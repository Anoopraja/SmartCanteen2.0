import { useEffect, useMemo, useState } from 'react'
import {
  Users,
  UserPlus,
  ShieldCheck,
  Search,
  Store,
  GraduationCap,
  RefreshCw,
} from 'lucide-react'
import { api } from '../../api/client.js'
import Modal from '../common/Modal.jsx'
import ErrorBox from '../common/ErrorBox.jsx'
import Empty from '../common/Empty.jsx'

const labels = {
  student: 'Student',
  vendor: 'Canteen staff',
  admin: 'Administrator',
}

export default function AdminUsers({ notify }) {
  const [users, setUsers] = useState([])
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [create, setCreate] = useState(false)
  async function load() {
    setError('')
    try {
      setUsers((await api('/admin/users')).users)
    } catch (e) {
      setError(e.message)
    }
  }
  useEffect(() => {
    load()
  }, [])
  const visible = useMemo(
    () =>
      users.filter(
        (u) =>
          (role === 'all' || u.role === role) &&
          `${u.name} ${u.email}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [users, query, role],
  )
  async function update(u, body) {
    const description = body.role
      ? 'Change ' +
        u.name +
        ' to ' +
        labels[body.role] +
        '? Their current sessions will end.'
      : body.isActive
        ? 'Reactivate ' + u.name + '?'
        : 'Deactivate ' + u.name + '? Their current sessions will end.'
    if (!confirm(description)) return
    setBusy(true)
    setError('')
    try {
      await api('/admin/users/' + u.id, { method: 'PATCH', body })
      await load()
      notify('Account updated.')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function addStaff(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const body = Object.fromEntries(new FormData(e.currentTarget))
    try {
      await api('/admin/staff', { method: 'POST', body })
      setCreate(false)
      await load()
      notify('Canteen staff account created.')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="admin-users">
      <div className="section-heading compact">
        <div>
          <h2>User management</h2>
          <p className="muted small">
            Manage student access and canteen staff accounts.
          </p>
        </div>
        <button
          className="primary"
          onClick={() => {
            setCreate(true)
            setError('')
          }}
        >
          <UserPlus size={18} /> Add staff
        </button>
      </div>
      <div className="admin-counts">
        {[
          [Users, 'All accounts', users.length],
          [
            GraduationCap,
            'Students',
            users.filter((u) => u.role === 'student').length,
          ],
          [
            Store,
            'Canteen staff',
            users.filter((u) => u.role === 'vendor').length,
          ],
          [
            ShieldCheck,
            'Admins',
            users.filter((u) => u.role === 'admin').length,
          ],
        ].map(([Icon, name, count]) => (
          <div className="metric" key={name}>
            <span className="metric-icon">
              <Icon size={21} />
            </span>
            <div>
              <small>{name}</small>
              <strong>{count}</strong>
            </div>
          </div>
        ))}
      </div>
      <ErrorBox message={error} />
      <div className="admin-filters">
        <label className="search">
          <Search size={18} />
          <input
            placeholder="Search users..."
            aria-label="Search users"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Filter by role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="all">All roles</option>
          {Object.entries(labels).map(([key, value]) => (
            <option key={key} value={key}>
              {value}
            </option>
          ))}
        </select>
        <button className="secondary" onClick={load}>
          <RefreshCw size={17} /> Refresh
        </button>
      </div>
      {!visible.length ? (
        <Empty
          icon={Users}
          title="No accounts found"
          body="Try a different search."
        />
      ) : (
        <div className="admin-list">
          {visible.map((u) => (
            <article className="admin-user-row" key={u.id}>
              <span className="avatar">{u.name[0].toUpperCase()}</span>
              <div className="flex1 admin-user-info">
                <strong>{u.name}</strong>
                <p className="small muted">{u.email}</p>
              </div>
              <span className={'badge ' + (u.isActive ? 'ready' : 'cancelled')}>
                {u.isActive ? 'Active' : 'Inactive'}
              </span>
              {u.role === 'admin' ? (
                <span className="badge admin-role">
                  <ShieldCheck size={14} /> Admin
                </span>
              ) : (
                <>
                  <select
                    aria-label={'Role for ' + u.name}
                    value={u.role}
                    disabled={busy}
                    onChange={(e) => update(u, { role: e.target.value })}
                  >
                    <option value="student">Student</option>
                    <option value="vendor">Canteen staff</option>
                  </select>
                  <button
                    className={'secondary ' + (u.isActive ? 'danger' : '')}
                    disabled={busy}
                    onClick={() => update(u, { isActive: !u.isActive })}
                  >
                    {u.isActive ? 'Deactivate' : 'Reactivate'}
                  </button>
                </>
              )}
            </article>
          ))}
        </div>
      )}
      {create && (
        <Modal title="Add canteen staff" onClose={() => setCreate(false)}>
          <h2>Add canteen staff</h2>
          <p className="muted small">
            Create a staff account with access to the kitchen and menu, not the
            admin dashboard.
          </p>
          <ErrorBox message={error} />
          <form onSubmit={addStaff}>
            <label>
              Full name
              <input name="name" required minLength={2} maxLength={60} />
            </label>
            <label>
              Email address
              <input
                name="email"
                type="email"
                required
                placeholder="staff@canteen.test"
              />
            </label>
            <label>
              Temporary password
              <input
                name="password"
                type="password"
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
              />
            </label>
            <button className="primary full" disabled={busy}>
              <UserPlus size={17} />
              {busy ? 'Creating…' : 'Create staff account'}
            </button>
          </form>
        </Modal>
      )}
    </section>
  )
}
