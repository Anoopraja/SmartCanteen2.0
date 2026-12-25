import {
  Clock3,
  MapPin,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react'
export default function Hero() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-tag">
            <span /> CAMPUS PICKUP · ORDER AHEAD
          </span>
          <h1>
            Good food.
            <br /> <em>Zero queues.</em>
          </h1>
          <p>
            Order from your hostel, relax while we cook, and pick it up when
            it’s ready.
          </p>
          <div className="hero-features">
            <span>
              <Clock3 size={17} /> Live order updates
            </span>
            <span>
              <MapPin size={17} /> Counter pickup
            </span>
          </div>
          <button
            className="hero-cta"
            onClick={() =>
              document
                .getElementById('menu')
                .scrollIntoView({ behavior: 'smooth' })
            }
          >
            Explore today’s menu <ArrowRight size={18} />
          </button>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit1" />
          <div className="orbit orbit2" />
          <div className="plate">
            <div className="plate-inner">🍛</div>
          </div>
          <span className="floating samosa">🥟</span>
          <span className="floating tea">☕</span>
          <div className="ready-float">
            <CheckCircle2 size={22} />
            <div>
              <strong>Ready to pick up!</strong>
              <small>No waiting in line</small>
            </div>
          </div>
        </div>
      </section>
      <div className="how">
        <div>
          <span>01</span>
          <div>
            <b>Choose your food</b>
            <small>From today’s menu</small>
          </div>
        </div>
        <ChevronRight className="how-arrow" />
        <div>
          <span>02</span>
          <div>
            <b>Wait at your hostel</b>
            <small>Track your order live</small>
          </div>
        </div>
        <ChevronRight className="how-arrow" />
        <div>
          <span>03</span>
          <div>
            <b>Collect & enjoy</b>
            <small>Show your pickup code</small>
          </div>
        </div>
      </div>
    </>
  )
}
