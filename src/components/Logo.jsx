export function Mark({ size = 28 }) {
  return <img className="logo-mark" src="/logo-mark.png" width={size} height={size} alt="" />
}
export default function Logo() {
  return <span className="logo"><Mark size={22} /><span className="wordmark">Stage Finder</span></span>
}
