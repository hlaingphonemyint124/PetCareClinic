// PageTransition and RouteWipe are deprecated.
// Page transitions are now handled by each page's own entrance
// animations (motion.div initial/animate) — no AnimatePresence
// wrapping Routes which causes blank screens on route change.
// These exports are kept as no-ops so any remaining imports compile.
export function PageTransition({ children }) { return children }
export function RouteWipe() { return null }
