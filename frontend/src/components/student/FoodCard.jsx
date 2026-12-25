import { Clock3, Leaf, Minus, Plus } from 'lucide-react'
import { money } from '../../utils/format.js'
export default function FoodCard({ m, cart, change }) {
  return (
    <article
      className={'food-card ' + (!m.available ? 'unavailable' : '')}
      key={m.id}
    >
      <div className="food-image" style={{ background: m.color }}>
        <span>{m.emoji}</span>
        <div className="food-time">
          <Clock3 size={13} />
          {m.minutes} min
        </div>
        {!m.available && <div className="sold">Sold out</div>}
      </div>
      <div className="food-body">
        <div className="food-category">
          <Leaf size={12} /> {m.category}
        </div>
        <h3>{m.name}</h3>
        <p>{m.description}</p>
        <div className="row between">
          <strong>{money(m.price)}</strong>
          {cart[m.id] && m.available ? (
            <div className="quantity">
              <button
                aria-label={'Remove ' + m.name}
                onClick={() => change(m.id, -1)}
              >
                <Minus size={15} />
              </button>
              <b>{cart[m.id]}</b>
              <button
                aria-label={'Add ' + m.name}
                onClick={() => change(m.id, 1)}
              >
                <Plus size={15} />
              </button>
            </div>
          ) : (
            <button
              className="add"
              disabled={!m.available}
              onClick={() => change(m.id, 1)}
            >
              <Plus size={17} /> Add
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
