import { createElement } from 'react'
import { useSeenOnce } from './useSeenOnce'

// Small, quiet effects shared by the programme pages. Everything is fully
// visible without JavaScript and when the visitor prefers reduced motion.

// Number pop-in: the figure rises 12px and fades in once.
export const PopNumber = ({ as = 'dd', className = '', children }) => {
  const [ref, waiting] = useSeenOnce(0.6)
  return createElement(as, {
    ref,
    className: `tabular-nums transition duration-500 ease-out ${waiting ? 'translate-y-3 opacity-0' : ''} ${className}`,
  }, children)
}

// A button or link arrow that moves 4px on hover or keyboard focus.
// The parent needs the `group` class.
export const Arrow = ({ className = 'h-4 w-4', icon }) => createElement(icon, {
  'aria-hidden': 'true',
  className: `${className} transition-transform duration-200 group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transform-none`,
})
