// A gray block where an image will go. `src` swaps in the real image.
export default function Placeholder({ src, alt = '', label, className = '' }) {
  if (src) return <img className={`media ${className}`} src={src} alt={alt} loading="lazy" />
  return (
    <div className={`media media--empty ${className}`} aria-hidden="true">
      {label}
    </div>
  )
}
