export const money = (n) => '₹' + n
export const shortId = (id) => id.slice(0, 6).toUpperCase()
export const statusLabels = {
  placed: 'Order placed',
  preparing: 'Preparing',
  ready: 'Ready for pickup',
  collected: 'Collected',
  cancelled: 'Cancelled',
}
export const steps = ['placed', 'preparing', 'ready', 'collected']
export const formatTime = (value) =>
  new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
