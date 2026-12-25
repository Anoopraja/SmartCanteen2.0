import { ShoppingBag, Minus, Plus, Receipt, ArrowRight } from 'lucide-react'
import { money } from '../../utils/format.js'
import Empty from '../common/Empty.jsx'
import ErrorBox from '../common/ErrorBox.jsx'

export default function Cart({
  cartItems,
  count,
  total,
  change,
  note,
  setNote,
  error,
  busy,
  user,
  place,
}) {
  return (
    <>
      <div className="cart-header">
        <div>
          <h3>Your order</h3>
          <p className="small muted">
            {count} {count === 1 ? 'item' : 'items'} selected
          </p>
        </div>
        <span className="cart-icon">
          <ShoppingBag size={23} />
        </span>
      </div>
      {!count ? (
        <Empty
          title="Your tray is empty"
          body="Add something tasty from the menu."
        />
      ) : (
        <>
          <div className="cart-list">
            {cartItems.map(({ m, qty, id }) => (
              <div className="cart-row" key={id}>
                <span className="mini-food" style={{ background: m.color }}>
                  {m.emoji}
                </span>
                <div className="flex1">
                  <strong>{m.name}</strong>
                  <div className="small muted">
                    {money(m.price * qty)} {!m.available && '· unavailable'}
                  </div>
                </div>
                <div className="quantity">
                  <button
                    aria-label={'Remove ' + m.name}
                    onClick={() => change(id, -1)}
                  >
                    <Minus size={14} />
                  </button>
                  <b>{qty}</b>
                  <button
                    aria-label={'Add ' + m.name}
                    onClick={() => change(id, 1)}
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <label className="note-label">
            Special instructions <small>(optional)</small>
            <input
              maxLength={200}
              placeholder="e.g. Less spicy"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <div className="cart-total">
            <span>Total</span>
            <strong>{money(total)}</strong>
          </div>
          <p className="payment">
            <Receipt size={16} /> Pay at the canteen on pickup
          </p>
          <ErrorBox message={error} />
          <button
            className="primary full"
            disabled={busy || cartItems.some((i) => !i.m.available)}
            onClick={place}
          >
            {busy ? 'Placing…' : user ? 'Place order' : 'Sign in to order'}
            <ArrowRight size={18} />
          </button>
        </>
      )}
    </>
  )
}
