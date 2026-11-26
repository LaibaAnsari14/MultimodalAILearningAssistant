import Link from "next/link";
import Card from "./Card";

const ACTION_CLASS =
  "text-[12px] lg:text-[13px] font-bold text-curio-accent rounded hover:text-curio-primary hover:underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent";

/**
 * Card with a heading row and optional action (link or button).
 * @param {string} title
 * @param {{label: string, href?: string, onClick?: () => void}} [action]
 */
export default function SectionCard({ title, action, children, className = "", style }) {
  return (
    <Card
      as="section"
      style={style}
      className={`px-3 pt-3.5 pb-2 lg:px-4 lg:pt-4 lg:pb-3 shadow-[0_8px_24px_-14px_rgba(27,29,74,0.18)] ${className}`}
    >
      <div className="flex items-center justify-between gap-3 px-1.5">
        <h2 className="text-[15.5px] lg:text-[17px] font-bold text-curio-ink">{title}</h2>
        {action?.href && (
          <Link href={action.href} className={ACTION_CLASS}>
            {action.label}
          </Link>
        )}
        {action?.onClick && (
          <button type="button" onClick={action.onClick} className={ACTION_CLASS}>
            {action.label}
          </button>
        )}
      </div>
      <div className="mt-1.5 space-y-0.5">{children}</div>
    </Card>
  );
}
