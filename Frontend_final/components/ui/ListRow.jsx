import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { tone as getTone } from "@/lib/tones";

/**
 * Icon tile + title/subtitle + optional trailing content + chevron.
 * Renders a Link (href), a button (onClick) or a plain div.
 *
 * @param {React.ComponentType} icon
 * @param {string} [tone]        - key from lib/tones.js (tile colour)
 * @param {string} [chevronTone] - key from lib/tones.js (chevron colour)
 * @param {React.ReactNode} title
 * @param {React.ReactNode} [subtitle]
 * @param {React.ReactNode} [trailing] - e.g. "System", a switch
 * @param {boolean} [chevron=true]
 * @param {boolean} [highlighted]  - tinted background (e.g. current item)
 * @param {string} [titleClassName] - full title styling (size, weight, colour); replaces the default
 */
export default function ListRow({
  href,
  onClick,
  icon: Icon,
  tone = "indigo",
  chevronTone,
  title,
  subtitle,
  trailing,
  chevron = true,
  highlighted = false,
  titleClassName = "text-[14px] lg:text-[15px] font-semibold text-curio-ink",
  className = "",
  ...rest
}) {
  const interactive = Boolean(href || onClick);
  const classes = `group w-full flex items-center gap-3 px-1.5 py-1.5 rounded-[12px] text-left transition-colors ${
    highlighted ? "bg-[#E1E4EF]" : interactive ? "hover:bg-curio-canvas" : ""
  } ${interactive ? "focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent" : ""} ${className}`;

  const content = (
    <>
      {Icon && (
        <span
          className={`w-[36px] h-[36px] lg:w-[40px] lg:h-[40px] rounded-[10px] flex items-center justify-center flex-shrink-0 ${getTone(tone).tile}`}
        >
          <Icon className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </span>
      )}
      <span className="flex-1 min-w-0">
        <span className={`block truncate ${titleClassName}`}>{title}</span>
        {subtitle && (
          <span className="block mt-0.5 text-[11px] lg:text-[12px] text-curio-muted truncate">{subtitle}</span>
        )}
      </span>
      {trailing}
      {chevron && (
        <ChevronRight
          className={`w-[17px] h-[17px] flex-shrink-0 transition-transform duration-200 ${
            interactive ? "group-hover:translate-x-0.5" : ""
          } ${chevronTone ? getTone(chevronTone).text : "text-curio-ink/70"}`}
          strokeWidth={2.2}
          aria-hidden="true"
        />
      )}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={classes} {...rest}>
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes} {...rest}>
        {content}
      </button>
    );
  }
  return (
    <div className={classes} {...rest}>
      {content}
    </div>
  );
}
