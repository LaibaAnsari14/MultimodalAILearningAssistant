import { RefreshCw } from "lucide-react";
import Card from "./Card";

/** Load-failure card with a retry button. */
export default function ErrorState({ title = "Something went wrong", message, onRetry }) {
  return (
    <Card className="mt-8 mx-auto max-w-[420px] p-6 text-center motion-safe:animate-fadeIn">
      <p className="text-[15px] font-semibold text-curio-ink">{title}</p>
      {message && <p className="mt-1.5 text-[13px] text-curio-muted">{message}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 h-[40px] px-4 rounded-[12px] bg-curio-primary text-white text-[14px] font-semibold transition-colors hover:bg-curio-accent"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Try again
        </button>
      )}
    </Card>
  );
}
