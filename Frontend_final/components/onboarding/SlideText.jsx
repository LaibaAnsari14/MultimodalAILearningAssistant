/**
 * Slide heading (with an accent-coloured highlight phrase) and description.
 */
export default function SlideText({ title, titleHighlight, description }) {
  return (
    <div>
      <h1
        className="text-[28px] leading-[34px] md:text-[40px] md:leading-[48px] lg:text-[52px] lg:leading-[60px] font-normal tracking-[-0.01em] text-curio-ink motion-safe:animate-fadeUp"
        style={{ animationDelay: "150ms" }}
      >
        {renderHighlighted(title, titleHighlight)}
      </h1>
      <p
        className="mt-2.5 lg:mt-5 max-w-[480px] text-[14.5px] leading-[22px] lg:text-[17px] lg:leading-[28px] text-curio-muted motion-safe:animate-fadeUp"
        style={{ animationDelay: "250ms" }}
      >
        {description}
      </p>
    </div>
  );
}

function renderHighlighted(text, highlight) {
  const index = highlight ? text.indexOf(highlight) : -1;
  if (index === -1) return text;

  return (
    <>
      {text.slice(0, index)}
      <span className="text-curio-accent">{highlight}</span>
      {text.slice(index + highlight.length)}
    </>
  );
}
