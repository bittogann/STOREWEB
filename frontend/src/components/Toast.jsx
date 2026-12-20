export default function Toast({ message, visible }) {
  return <div className={`toast${visible ? ' show' : ''}`} role="status">{message}</div>
}
