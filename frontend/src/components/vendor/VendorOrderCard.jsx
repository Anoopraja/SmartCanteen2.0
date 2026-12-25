import { CheckCircle2 } from 'lucide-react'
import Badge from '../common/Badge.jsx'
import { money, shortId, formatTime } from '../../utils/format.js'
export default function VendorOrderCard({
  o,
  busy,
  update,
  setPickup,
  setCode,
  setError,
}) {
  return (
    <article className="order-card" key={o.id}>
      <div className="row between">
        <div>
          <div className="eyebrow">
            #{shortId(o.id)} · {formatTime(o.created)}
          </div>
          <h3>{o.customer}</h3>
        </div>
        <Badge status={o.status} />
      </div>
      <div className="order-items">
        {o.items.map((i) => (
          <div key={i.id}>
            <span>
              {i.emoji} {i.qty} × {i.name}
            </span>
            <b>{money(i.qty * i.price)}</b>
          </div>
        ))}
      </div>
      {o.note && <p className="order-note">Note: {o.note}</p>}
      <div className="row between">
        <strong>Total {money(o.total)}</strong>
        <span className="small muted">Pay at pickup</span>
      </div>
      <div className="order-actions">
        {o.status === 'placed' && (
          <>
            <button
              className="secondary danger"
              disabled={busy}
              onClick={() => {
                if (confirm('Decline order?')) update(o.id, 'cancelled')
              }}
            >
              Decline
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => update(o.id, 'preparing')}
            >
              Accept & prepare
            </button>
          </>
        )}
        {o.status === 'preparing' && (
          <button
            className="primary"
            disabled={busy}
            onClick={() => update(o.id, 'ready')}
          >
            Mark ready <CheckCircle2 size={16} />
          </button>
        )}
        {o.status === 'ready' && (
          <button
            className="primary"
            onClick={() => {
              setPickup(o)
              setCode('')
              setError('')
            }}
          >
            Confirm pickup
          </button>
        )}
      </div>
    </article>
  )
}
