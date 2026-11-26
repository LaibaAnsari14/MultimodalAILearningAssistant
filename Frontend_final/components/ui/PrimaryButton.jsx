/** Primary call-to-action button (full width by default; override via className). */
export default function PrimaryButton({ children, className = "", disabled = false, ...props }) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={`w-full h-[48px] rounded-[14px] bg-curio-primary text-white text-[15px] font-semibold
        transition-all duration-200 hover:bg-curio-accent hover:shadow-[0_10px_24px_-10px_rgba(47,49,146,0.7)]
        active:scale-[0.98] active:bg-curio-navyDark
        disabled:opacity-60 disabled:cursor-not-allowed
        focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent focus-visible:ring-offset-2 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
