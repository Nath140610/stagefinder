export const Button = ({ variant = 'primary', ...p }) => <button className={`btn ${variant}`} {...p} />
export const Field = ({ label, children }) => <label className="field"><span>{label}</span>{children}</label>
export const Check = () => (
  <svg className="check" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M15 27l8 8 14-16" /></svg>
)

// One line icon set: 24px grid, 1.5 stroke, colored by the text around it.
const PATHS = {
  arrow: ['M7 17 17 7', 'M8 7h9v9'],
  mail: ['M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'm4 7 8 6 8-6'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'm20 20-4-4'],
  locate: ['M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M12 2v3M12 19v3M2 12h3M19 12h3', 'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z'],
  refresh: ['M20 11a8 8 0 1 0-2.3 5.7', 'M20 4v7h-7']
}
export const Icon = ({ name, size = 16 }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {PATHS[name].map((d) => <path key={d} d={d} />)}
  </svg>
)
