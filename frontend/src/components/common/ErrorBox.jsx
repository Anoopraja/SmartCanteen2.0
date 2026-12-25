import { AlertCircle } from 'lucide-react'

export default function ErrorBox({ message }) {
  return message ? (
    <div className="error" role="alert">
      <AlertCircle size={18} />
      {message}
    </div>
  ) : null
}
