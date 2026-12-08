"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import ROUTES from "@/config/routes";
import { PRACTICE_KIND, PRACTICE_TOOLS } from "@/config/practiceTools";
import practiceService from "@/services/practiceService";
import useAsyncData from "@/hooks/useAsyncData";

import PageHeader from "@/components/ui/PageHeader";

const fetchHistory = () => practiceService.getHistory();

const CARD =
  "group flex items-center gap-3.5 px-3 py-3.5 lg:px-4 lg:py-4 rounded-[16px] bg-white border border-[#E6E8F2] shadow-[0_1px_2px_rgba(27,29,74,0.04)] " +
  "transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent";
const TILE =
  "w-[40px] h-[40px] lg:w-[46px] lg:h-[46px] rounded-[10px] bg-[#E4E6F8] text-curio-accent flex items-center justify-center flex-shrink-0";
const CHEVRON =
  "w-[17px] h-[17px] text-curio-primary flex-shrink-0 transition-transform duration-200 group-hover:translate-x-0.5";

/**
 * Screen: Practice Tools (web view)
 * Generate tools (static config) + saved history (practiceService).
 * Desktop: tools in three columns, history in two.
 */
export default function PracticeScreen() {
  const { data: history, loading, error, reload } = useAsyncData(fetchHistory);

  return (
    <div className="max-w-[1000px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Practice Tools" />

      <section className="mt-6" aria-labelledby="generate-heading">
        <h2 id="generate-heading" className="text-[17px] lg:text-[19px] font-bold text-curio-ink">
          Generate
        </h2>
        <p className="mt-0.5 text-[12px] lg:text-[13px] text-curio-muted">Create summaries, quizzes and exam prep from your notes.</p>

        <div className="mt-3 grid gap-3 lg:grid-cols-2 lg:gap-4">
          {PRACTICE_TOOLS.map(({ id, title, description, href, icon: Icon }, i) => (
            <Link
              key={id}
              href={href}
              className={`${CARD} motion-safe:animate-fadeUp`}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <span className={TILE}>
                <Icon className="w-[19px] h-[19px]" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[14.5px] lg:text-[15.5px] font-bold text-curio-accent">{title}</span>
                <span className="block mt-0.5 text-[11.5px] lg:text-[12.5px] text-curio-muted">{description}</span>
              </span>
              <ChevronRight className={CHEVRON} strokeWidth={2.2} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-7" aria-labelledby="history-heading">
        <h2 id="history-heading" className="text-[17px] lg:text-[19px] font-bold text-curio-ink">
          History
        </h2>
        <p className="mt-0.5 text-[12px] lg:text-[13px] text-curio-muted">
          Summaries and quiz attempts are saved automatically.
        </p>

        <div className="mt-3 grid gap-3 lg:grid-cols-2 lg:gap-4">
          {loading && !history ? (
            [0, 1].map((i) => <div key={i} className="h-[72px] rounded-[16px] bg-[#E1E4F0] animate-pulse" />)
          ) : error && !history ? (
            <p className="text-[13px] text-curio-muted">
              Couldn’t load your history.{" "}
              <button type="button" onClick={reload} className="font-semibold text-curio-accent hover:underline">
                Try again
              </button>
            </p>
          ) : history.length === 0 ? (
            <p className="text-[13px] text-curio-muted">Nothing yet — generate a summary or quiz to get started.</p>
          ) : (
            history.map((item, i) => {
              const kind = PRACTICE_KIND[item.kind] ?? PRACTICE_KIND.summary;
              const Icon = kind.icon;
              return (
                <Link
                  key={item.id}
                  href={ROUTES.practiceHistoryItem(item.kind, item.id)}
                  className={`${CARD} motion-safe:animate-fadeUp`}
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <span className={TILE}>
                    <Icon className="w-[19px] h-[19px]" strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] lg:text-[16px] font-bold text-curio-ink truncate">{item.title}</span>
                    <span className="mt-1 flex items-center gap-2 text-[11.5px] lg:text-[12.5px] text-curio-muted">
                      {kind.label}
                      {item.score != null && item.total != null && (
                        <span className="px-2 py-0.5 rounded-full bg-[#E4E6F8] text-curio-accent text-[11px] font-semibold">
                          {item.score}/{item.total}
                        </span>
                      )}
                    </span>
                  </span>
                  <ChevronRight className={CHEVRON} strokeWidth={2.2} aria-hidden="true" />
                </Link>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
