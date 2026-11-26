import Link from "next/link";

const BASE =
  "relative w-[38px] h-[38px] lg:w-[42px] lg:h-[42px] rounded-[12px] bg-white border border-[#E6E8F2] flex items-center justify-center text-curio-ink flex-shrink-0 " +
  "transition-all duration-200 hover:shadow-md hover:-translate-y-px active:scale-95 " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent";

/**
 * Square white icon button. Renders a Link when `href` is given.
 * @param {string} label - accessible name
 * @param {boolean} [dot] - show a notification dot
 */
export default function IconButton({ href, label, icon: Icon, dot = false, className = "", ...props }) {
  const content = (
    <>
      <Icon className="w-[20px] h-[20px]" strokeWidth={1.8} aria-hidden="true" />
      {dot && (
        <span className="absolute top-[8px] right-[9px] w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
      )}
    </>
  );

  if (href) {
    return (
      <Link href={href} aria-label={label} className={`${BASE} ${className}`} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" aria-label={label} className={`${BASE} ${className}`} {...props}>
      {content}
    </button>
  );
}
