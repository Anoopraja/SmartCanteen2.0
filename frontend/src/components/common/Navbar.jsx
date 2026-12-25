import { UtensilsCrossed, ShoppingBag, LogOut, UserRound } from 'lucide-react'
import Brand from './Brand.jsx'
export default function Navbar({ user, view, setView, logout, onSignIn }) {
  return (
    <header className="nav">
      <div className="nav-inner">
        <button
          className="brand-button"
          onClick={() => setView('menu')}
          aria-label="SmartCanteen home"
        >
          <Brand />
        </button>
        <nav>
          {user?.role !== 'vendor' && (
            <>
              <button
                className={view === 'menu' ? 'active' : ''}
                onClick={() => setView('menu')}
              >
                <UtensilsCrossed size={18} /> <span>Menu</span>
              </button>
              <button
                className={view === 'orders' ? 'active' : ''}
                onClick={() => setView('orders')}
              >
                <ShoppingBag size={18} /> <span>My orders</span>
              </button>
            </>
          )}
        </nav>
        <div className="nav-account">
          {user ? (
            <>
              <div className="account-info">
                <span className="avatar">{user.name[0].toUpperCase()}</span>
                <span>
                  <b>{user.name}</b>
                  <small>
                    {user.role === 'vendor' ? 'Canteen staff' : 'Student'}
                  </small>
                </span>
              </div>
              <button
                className="icon-btn"
                onClick={logout}
                aria-label="Sign out"
              >
                <LogOut size={19} />
              </button>
            </>
          ) : (
            <button className="primary" onClick={onSignIn}>
              <UserRound size={17} /> Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
