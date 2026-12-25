import { useEffect } from 'react'
import { X } from 'lucide-react'

export default function Modal({ children, onClose, title }) {
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])
  return (
    <div className="overlay" onClick={onClose}>
      <section
        className="modal"
        aria-modal="true"
        role="dialog"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="icon-btn close" aria-label="Close" onClick={onClose}>
          <X />
        </button>
        {children}
      </section>
    </div>
  )
}
