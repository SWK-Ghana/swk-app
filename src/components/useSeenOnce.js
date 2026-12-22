import { useEffect, useRef, useState } from 'react'

// Runs once when the element first scrolls into view. Elements already on
// screen at load count as seen, so nothing near the top waits. Returns
// [ref, waiting]; `waiting` stays false without JavaScript support and when
// the visitor prefers reduced motion, so content is always visible.
export const useSeenOnce = (threshold = 0.5) => {
  const ref = useRef(null)
  const [waiting, setWaiting] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    if (el.getBoundingClientRect().top < window.innerHeight * 0.85) return undefined
    setWaiting(true)
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setWaiting(false); io.disconnect() }
    }, { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [threshold])
  return [ref, waiting]
}
