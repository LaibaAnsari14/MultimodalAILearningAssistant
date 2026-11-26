"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";

/**
 * Small popover menu of links.
 * @param {React.ReactNode} trigger - content of the trigger button
 * @param {string} label - accessible name of the trigger
 * @param {{id: string, label: string, href: string}[]} items
 */
export default function DropdownMenu({ trigger, label, items, triggerClassName = "" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className={triggerClassName}
      >
        {trigger}
      </button>

      {open && (
        <ul
          id={menuId}
          role="menu"
          className="absolute right-0 top-full mt-1 z-20 min-w-[180px] py-1.5 rounded-[12px] bg-white border border-[#E6E8F2] shadow-lg motion-safe:animate-fadeIn"
        >
          {items.map((item) => (
            <li key={item.id} role="none">
              <Link
                role="menuitem"
                href={item.href}
                onClick={() => setOpen(false)}
                className="block px-3.5 py-2 text-[13.5px] text-curio-ink hover:bg-curio-canvas focus:bg-curio-canvas focus:outline-none"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
