import { statusLabels } from '../../utils/format.js'

export default function Badge({ status }) {
  return (
    <span className={'badge ' + status}>
      <i />
      {statusLabels[status] || status}
    </span>
  )
}
