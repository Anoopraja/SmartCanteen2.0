import { useEffect, useState } from 'react'
import {
  RefreshCw,
  ClipboardList,
  ChefHat,
  PackageCheck,
  CheckCircle2,
  UtensilsCrossed,
  Plus,
  Users,
  Pencil,
} from 'lucide-react'
import { api } from '../api/client.js'
import { statusLabels } from '../utils/format.js'
import ErrorBox from '../components/common/ErrorBox.jsx'
import Modal from '../components/common/Modal.jsx'
import Empty from '../components/common/Empty.jsx'
import VendorOrderCard from '../components/vendor/VendorOrderCard.jsx'
import VendorMenuItem from '../components/vendor/VendorMenuItem.jsx'
import AdminUsers from '../components/admin/AdminUsers.jsx'

export default function VendorPage({
  menu,
  reloadMenu,
  notify,
  isAdmin = false,
}) {
  const [orders, setOrders] = useState([]),
    [tab, setTab] = useState('queue'),
    [filter, setFilter] = useState('active'),
    [error, setError] = useState(''),
    [pickup, setPickup] = useState(null),
    [code, setCode] = useState(''),
    [newItem, setNewItem] = useState(false),
    [editItem, setEditItem] = useState(null),
    [busy, setBusy] = useState(false)
  async function load() {
    try {
      setOrders((await api('/vendor/orders')).orders)
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }
  useEffect(() => {
    load()
    const t = setInterval(load, 5000)
    return () => clearInterval(t)
  }, [])
  async function update(id, status, extra = {}) {
    setBusy(true)
    setError('')
    try {
      await api('/vendor/orders/' + id, {
        method: 'PATCH',
        body: { status, ...extra },
      })
      setPickup(null)
      setCode('')
      await load()
      notify(statusLabels[status])
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function toggle(m) {
    try {
      await api('/vendor/menu/' + m.id, {
        method: 'PATCH',
        body: { available: !m.available },
      })
      await reloadMenu()
      notify(m.available ? 'Item marked sold out' : 'Item available')
    } catch (e) {
      setError(e.message)
    }
  }
  async function addMenu(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const data = Object.fromEntries(new FormData(e.target))
    try {
      await api('/vendor/menu' + (editItem ? '/' + editItem.id : ''), {
        method: editItem ? 'PUT' : 'POST',
        body: {
          ...data,
          price: Number(data.price),
          minutes: Number(data.minutes),
        },
      })
      setNewItem(false)
      setEditItem(null)
      await reloadMenu()
      notify(editItem ? 'Menu item updated.' : 'Menu item added.')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const stats = {
    placed: orders.filter((o) => o.status === 'placed').length,
    preparing: orders.filter((o) => o.status === 'preparing').length,
    ready: orders.filter((o) => o.status === 'ready').length,
    collected: orders.filter((o) => o.status === 'collected').length,
  }
  const visible = orders.filter(
    (o) =>
      filter === 'all' ||
      (filter === 'active' &&
        ['placed', 'preparing', 'ready'].includes(o.status)) ||
      o.status === filter,
  )
  return (
    <main className="vendor-main">
      <div className="section-heading">
        <div>
          <div className="eyebrow">
            {isAdmin ? 'ADMIN WORKSPACE' : 'CANTEEN WORKSPACE'}
          </div>
          <h1>{isAdmin ? 'Admin dashboard' : 'Good service starts here.'}</h1>
          <p>
            {isAdmin
              ? 'Manage students, staff, the full menu and all orders.'
              : 'Manage incoming orders, update the kitchen and hand over pickups.'}
          </p>
        </div>
        <button className="secondary" onClick={load}>
          <RefreshCw size={18} /> Refresh
        </button>
      </div>
      <div className="metric-grid">
        {[
          ['placed', 'New orders', ClipboardList],
          ['preparing', 'In the kitchen', ChefHat],
          ['ready', 'Awaiting pickup', PackageCheck],
          ['collected', 'Collected', CheckCircle2],
        ].map(([key, label, Icon]) => (
          <div className="metric" key={key}>
            <span className={'metric-icon ' + key}>
              <Icon size={23} />
            </span>
            <div>
              <small>{label}</small>
              <strong>{stats[key]}</strong>
            </div>
          </div>
        ))}
      </div>
      <div className="vendor-tabs">
        <button
          className={tab === 'queue' ? 'active' : ''}
          onClick={() => setTab('queue')}
        >
          <ClipboardList size={18} /> Order queue
        </button>
        <button
          className={tab === 'menu' ? 'active' : ''}
          onClick={() => setTab('menu')}
        >
          <UtensilsCrossed size={18} /> Manage menu
        </button>
        {isAdmin && (
          <button
            className={tab === 'users' ? 'active' : ''}
            onClick={() => setTab('users')}
          >
            <Users size={18} /> Users & staff
          </button>
        )}
      </div>
      <ErrorBox message={error} />
      {tab === 'queue' ? (
        <>
          <div className="section-heading compact">
            <h2>Order queue</h2>
            <label>
              Show{' '}
              <select
                aria-label="Filter orders"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="active">Active orders</option>
                <option value="all">All orders</option>
                {Object.keys(statusLabels).map((s) => (
                  <option key={s} value={s}>
                    {statusLabels[s]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!visible.length ? (
            <Empty
              icon={ChefHat}
              title="You're all caught up"
              body="New orders will appear automatically."
            />
          ) : (
            <div className="vendor-orders">
              {visible.map((o) => (
                <VendorOrderCard
                  key={o.id}
                  {...{ o, busy, update, setPickup, setCode, setError }}
                />
              ))}
            </div>
          )}
        </>
      ) : tab === 'users' && isAdmin ? (
        <AdminUsers notify={notify} />
      ) : (
        <>
          <div className="section-heading compact">
            <h2>Today's menu</h2>
            <button
              className="primary"
              onClick={() => {
                setEditItem(null)
                setNewItem(true)
                setError('')
              }}
            >
              <Plus size={18} /> Add item
            </button>
          </div>
          <div className="vendor-menu">
            {menu.map((m) => (
              <VendorMenuItem
                key={m.id}
                m={m}
                toggle={toggle}
                onEdit={() => {
                  setError('')
                  setEditItem(m)
                  setNewItem(true)
                }}
              />
            ))}
          </div>
        </>
      )}
      {pickup && (
        <Modal title="Confirm pickup" onClose={() => setPickup(null)}>
          <h2>Confirm pickup</h2>
          <p className="muted">
            Ask {pickup.customer} for their 4-digit code. Confirm only after
            payment and handover.
          </p>
          <ErrorBox message={error} />
          <form
            onSubmit={(e) => {
              e.preventDefault()
              update(pickup.id, 'collected', { code })
            }}
          >
            <label>
              Pickup code
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                pattern="[0-9]{4}"
                maxLength={4}
                inputMode="numeric"
                required
                autoFocus
              />
            </label>
            <button disabled={busy} className="primary full">
              Confirm collected <PackageCheck size={18} />
            </button>
          </form>
        </Modal>
      )}
      {newItem && (
        <Modal
          title={editItem ? 'Edit menu item' : 'Add menu item'}
          onClose={() => {
            setNewItem(false)
            setEditItem(null)
          }}
        >
          <h2>{editItem ? 'Edit menu item' : 'Add menu item'}</h2>
          <ErrorBox message={error} />
          <form onSubmit={addMenu}>
            <label>
              Name
              <input
                name="name"
                defaultValue={editItem?.name || ''}
                required
                maxLength={60}
              />
            </label>
            <label>
              Category
              <select
                name="category"
                defaultValue={editItem?.category || 'Meals'}
              >
                <option>Meals</option>
                <option>Snacks</option>
                <option>Drinks</option>
              </select>
            </label>
            <label>
              Description
              <input
                name="description"
                defaultValue={editItem?.description || ''}
                maxLength={160}
              />
            </label>
            <div className="row">
              <label className="flex1">
                Price (₹)
                <input
                  name="price"
                  defaultValue={editItem?.price || ''}
                  type="number"
                  min="1"
                  max="10000"
                  required
                />
              </label>
              <label className="flex1">
                Prep minutes
                <input
                  name="minutes"
                  defaultValue={editItem?.minutes || ''}
                  type="number"
                  min="1"
                  max="60"
                  required
                />
              </label>
            </div>
            <label>
              Food emoji
              <input
                name="emoji"
                defaultValue={editItem?.emoji || ''}
                placeholder="🍴"
                maxLength={8}
              />
            </label>
            <button disabled={busy} className="primary full">
              {editItem ? <Pencil size={18} /> : <Plus size={18} />}{' '}
              {editItem ? 'Save changes' : 'Add to menu'}
            </button>
          </form>
        </Modal>
      )}
    </main>
  )
}
