import { useRef, useState } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { cn } from '../../lib/utils'

/**
 * SpotlightCard - Award-winning interactive card with:
 * 1. Cursor-tracking ambient radial light beam (warm amber glow).
 * 2. Subtle 3D perspective spring tilt responding to cursor position.
 * 3. Tactile spring lift on hover.
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(200, 121, 44, 0.12)',
  tilt = true,
  onClick,
  ...props
}) {
  const cardRef = useRef(null)
  const [isHovered, setIsHovered] = useState(false)

  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)

  // Spring physics for tilt
  const springConfig = { damping: 25, stiffness: 350 }
  const smoothMouseX = useSpring(mouseX, springConfig)
  const smoothMouseY = useSpring(mouseY, springConfig)

  const rotateX = useTransform(smoothMouseY, [-0.5, 0.5], tilt ? [4, -4] : [0, 0])
  const rotateY = useTransform(smoothMouseX, [-0.5, 0.5], tilt ? [-4, 4] : [0, 0])

  const handleMouseMove = (e) => {
    if (!cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    // Set CSS variables for radial gradient spotlight
    cardRef.current.style.setProperty('--spotlight-x', `${x}px`)
    cardRef.current.style.setProperty('--spotlight-y', `${y}px`)

    // Normalized coordinates (-0.5 to 0.5) for 3D tilt
    mouseX.set(x / rect.width - 0.5)
    mouseY.set(y / rect.height - 0.5)
  }

  const handleMouseEnter = () => {
    setIsHovered(true)
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    mouseX.set(0)
    mouseY.set(0)
  }

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{
        rotateX,
        rotateY,
        transformStyle: 'preserve-3d',
      }}
      whileHover={{ y: -4, scale: 1.008 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-line/80 bg-white/95 transition-shadow duration-300',
        'hover:border-amber-300/80 hover:shadow-[0_16px_36px_-12px_rgba(200,121,44,0.18)]',
        className,
      )}
      {...props}
    >
      {/* Dynamic Cursor Spotlight Beam */}
      <div
        className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(400px circle at var(--spotlight-x, 50%) var(--spotlight-y, 50%), ${spotlightColor}, transparent 75%)`,
        }}
      />

      {/* Internal Content */}
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  )
}
