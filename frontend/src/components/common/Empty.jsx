import { ShoppingBag } from 'lucide-react'

export default function Empty({
  icon: Icon = ShoppingBag,
  title,
  body,
  action,
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon size={32} />
      </div>
      <h3>{title}</h3>
      <p>{body}</p>
      {action}
    </div>
  )
}
