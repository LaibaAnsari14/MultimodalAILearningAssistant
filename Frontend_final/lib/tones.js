/**
 * Shared colour tones for icon tiles / accents.
 * `tile` = background + icon colour, `text` = matching foreground only.
 */
export const TONES = {
  indigo: { tile: "bg-[#E4E6F8] text-curio-accent", text: "text-curio-accent" },
  cyan: { tile: "bg-[#DDF0F4] text-[#1593A6]", text: "text-[#1593A6]" },
  teal: { tile: "bg-[#DCEDED] text-[#4E8E8C]", text: "text-[#4E8E8C]" },
  green: { tile: "bg-[#DDF3EC] text-[#13866A]", text: "text-[#13866A]" },
  amber: { tile: "bg-[#F3E7D9] text-[#B7791F]", text: "text-[#B7791F]" },
  rose: { tile: "bg-[#F6E2E6] text-[#D04A5A]", text: "text-[#D04A5A]" },
  danger: { tile: "bg-[#FCE4E6] text-[#D63A4A]", text: "text-[#D63A4A]" },
};

export const tone = (name) => TONES[name] ?? TONES.indigo;
