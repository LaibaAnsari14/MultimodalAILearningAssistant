import Link from "next/link";
import { Search } from "lucide-react";
import ROUTES from "@/config/routes";

/** Search entry point on the dashboard — opens the Search screen. */
export default function SearchBar({ placeholder = "Search courses, notes, or topics" }) {
  return (
    <Link
      href={ROUTES.search}
      className="group h-[46px] flex items-center gap-3 px-4 rounded-[14px] bg-white border border-[#E2E5F0] transition-all duration-200
        hover:border-[#C9CDE3] hover:shadow-sm focus:outline-none focus-visible:border-curio-accent focus-visible:ring-[3px] focus-visible:ring-curio-accent/15"
    >
      <Search className="w-[19px] h-[19px] text-curio-accent flex-shrink-0" strokeWidth={2} aria-hidden="true" />
      <span className="flex-1 min-w-0 truncate text-[14.5px] text-curio-muted">{placeholder}</span>
    </Link>
  );
}
