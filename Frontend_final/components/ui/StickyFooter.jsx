/**
 * Keeps a primary action pinned to the bottom of the viewport while the page
 * scrolls — above the mobile tab bar, at the window edge on desktop.
 */
export default function StickyFooter({ children, className = "" }) {
  return (
    <div
      className={`sticky bottom-[72px] lg:bottom-0 z-20 -mx-5 md:-mx-8 px-5 md:px-8 pt-6 pb-3 lg:pb-6
        bg-gradient-to-t from-curio-canvas via-curio-canvas/95 to-transparent ${className}`}
    >
      {children}
    </div>
  );
}
