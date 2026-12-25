import { money } from '../../utils/format.js'
export default function VendorMenuItem({ m, toggle, onEdit }) {
  return (
    <article key={m.id} className="vendor-menu-row">
      <span className="mini-food" style={{ background: m.color }}>
        {m.emoji}
      </span>
      <div className="flex1">
        <strong>{m.name}</strong>
        <p className="small muted">
          {m.category} · {money(m.price)} · {m.minutes} min
        </p>
      </div>
      <span className={'badge ' + (m.available ? 'ready' : 'cancelled')}>
        {m.available ? 'Available' : 'Sold out'}
      </span>
      <button
        className="secondary"
        onClick={onEdit}
        aria-label={'Edit ' + m.name}
      >
        Edit
      </button>
      <button className="secondary" onClick={() => toggle(m)}>
        {m.available ? 'Mark sold out' : 'Make available'}
      </button>
    </article>
  )
}
