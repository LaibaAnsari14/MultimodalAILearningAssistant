import { CircleCheck, Clock3, RotateCw } from "lucide-react";

/**
 * Green confirmation card shown after a reset link is sent,
 * with a resend countdown that turns into a "Resend link" action.
 *
 * @param {string} maskedEmail
 * @param {number} expiresInMinutes
 * @param {number} resendIn          - seconds left before resend is allowed
 * @param {string} resendInFormatted - "mm:ss"
 * @param {() => void} onResend
 * @param {boolean} resending
 */
export default function ResetLinkSentNotice({
  maskedEmail,
  expiresInMinutes,
  resendIn,
  resendInFormatted,
  onResend,
  resending = false,
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full rounded-[16px] border border-[#A8DFC9] bg-[#DDF3EC] px-4 py-4 lg:px-5 motion-safe:animate-fadeUp"
    >
      <div className="flex items-center gap-2.5">
        <CircleCheck className="w-[20px] h-[20px] text-[#13866A]" strokeWidth={1.8} aria-hidden="true" />
        <p className="text-[15px] lg:text-[16px] text-[#13866A]">Reset link sent</p>
      </div>

      <p className="mt-3 text-[11.5px] lg:text-[13px] leading-[18px] text-curio-ink">
        Check {maskedEmail}. The link expires in {expiresInMinutes} minutes.
      </p>

      <div className="mt-2.5 pl-[9px]">
        {resendIn > 0 ? (
          <p className="inline-flex items-center gap-1.5 text-[10.5px] lg:text-[12px] font-bold text-[#13866A]">
            <Clock3 className="w-[13px] h-[13px]" strokeWidth={2} aria-hidden="true" />
            Resend available in {resendInFormatted}
          </p>
        ) : (
          <button
            type="button"
            onClick={onResend}
            disabled={resending}
            className="inline-flex items-center gap-1.5 text-[10.5px] lg:text-[12px] font-bold text-[#13866A] rounded transition-colors hover:text-[#0B6450] hover:underline underline-offset-2 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#13866A]"
          >
            <RotateCw
              className={`w-[13px] h-[13px] ${resending ? "animate-spin" : ""}`}
              strokeWidth={2}
              aria-hidden="true"
            />
            {resending ? "Resending..." : "Resend link"}
          </button>
        )}
      </div>
    </div>
  );
}
