import { CheckCircle2, Clock3 } from 'lucide-react'
import { money, formatTime, shortId, steps } from '../../utils/format.js'
import Badge from '../common/Badge.jsx'

export default function OrderCard({ order, onCancel }) {
  let stage = steps.indexOf(order.status)
  return (
    <article className="order-card">
      <div className="row between">
        <div>
          <div className="eyebrow">ORDER #{shortId(order.id)}</div>
          <h3>{order.items.map((i) => i.name).join(' · ')}</h3>
          <p className="small muted">
            {formatTime(order.created)} ·{' '}
            {order.items.reduce((s, i) => s + i.qty, 0)} items ·{' '}
            {money(order.total)}
          </p>
        </div>
        <Badge status={order.status} />
      </div>
      {stage >= 0 && (
        <div className="progress">
          {steps.map((s, i) => (
            <div
              key={s}
              className={'progress-step ' + (i <= stage ? 'done' : '')}
            >
              <span>
                {i <= stage ? (
                  <CheckCircle2 size={20} />
                ) : (
                  <span className="dot" />
                )}
              </span>
              <small>{['Placed', 'Cooking', 'Ready', 'Picked up'][i]}</small>
            </div>
          ))}
        </div>
      )}
      {order.status === 'ready' ? (
        <div className="pickup">
          <div>
            <strong>Time to head to the canteen!</strong>
            <p>Show this code at the pickup counter.</p>
          </div>
          <b>{order.pickupCode}</b>
        </div>
      ) : order.status === 'preparing' || order.status === 'placed' ? (
        <p className="order-note">
          <Clock3 size={16} /> Estimated prep: {order.eta} min. Stay in your
          hostel until ready.
        </p>
      ) : null}
      {order.status === 'placed' && (
        <button className="text-btn danger" onClick={() => onCancel(order.id)}>
          Cancel order
        </button>
      )}
    </article>
  )
}
