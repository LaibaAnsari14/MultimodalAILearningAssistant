"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, LoaderCircle, Sparkles } from "lucide-react";

import ROUTES from "@/config/routes";
import { SUMMARY_STYLES } from "@/config/practiceOptions";
import summaryService from "@/services/summaryService";
import useStudyCatalog from "@/hooks/useStudyCatalog";

import PageHeader from "@/components/ui/PageHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import StickyFooter from "@/components/ui/StickyFooter";
import ErrorState from "@/components/ui/ErrorState";
import SelectField from "@/components/form/SelectField";
import RadioCard from "@/components/form/RadioCard";

/**
 * Screen: Generate summary (web view)
 * Pick a material + style, generate, then open the summary.
 */
export default function GenerateSummaryScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const catalog = useStudyCatalog();

  const [materialId, setMaterialId] = useState("");
  const [style, setStyle] = useState("detailed");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (catalog.ready && !materialId) setMaterialId(catalog.defaultMaterialId(params.get("material"), params.get("course")));
  }, [catalog, materialId, params]);

  const generate = async () => {
    if (!materialId || generating) return;
    setGenerating(true);
    setError("");
    try {
      const { id } = await summaryService.generate({ materialId, style });
      router.push(ROUTES.summaryView(id));
    } catch (err) {
      setError(err.message || "Couldn’t generate the summary. Please try again.");
      setGenerating(false);
    }
  };

  const course = catalog.courseOf(materialId);

  return (
    <div className="max-w-[720px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 min-h-[calc(100vh-88px)] lg:min-h-screen flex flex-col">
      <PageHeader title="Generate summary" subtitle={course?.title} fallbackHref={ROUTES.practice} />

      {catalog.error && !catalog.ready ? (
        <ErrorState title="Couldn’t load your materials" message={catalog.error.message} onRetry={catalog.reload} />
      ) : (
        <div className="mt-4 flex-1 space-y-5 motion-safe:animate-fadeUp">
          <SelectField
            id="summary-material"
            label="Learning material"
            icon={FileText}
            options={catalog.materials.map((m) => ({ value: m.id, label: m.title }))}
            placeholder={catalog.ready ? "Choose a material" : "Loading…"}
            value={materialId}
            onChange={setMaterialId}
            disabled={generating}
          />

          <div>
            <p id="summary-style" className="text-[12.5px] lg:text-[13.5px] font-semibold text-curio-ink">
              Summary style
            </p>
            <div role="radiogroup" aria-labelledby="summary-style" className="mt-2 space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
              {SUMMARY_STYLES.map((s) => (
                <RadioCard
                  key={s.value}
                  checked={style === s.value}
                  onSelect={() => setStyle(s.value)}
                  label={s.label}
                  description={s.description}
                  icon={s.icon}
                  disabled={generating}
                  className="px-3 py-5 lg:py-6"
                />
              ))}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-[13px] text-red-500">
              {error}
            </p>
          )}
        </div>
      )}

      <StickyFooter>
        <PrimaryButton
          onClick={generate}
          disabled={!materialId || generating}
          className="!h-[48px] lg:!h-[52px] inline-flex items-center justify-center gap-2.5"
        >
          {generating ? (
            <LoaderCircle className="w-[18px] h-[18px] animate-spin" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Sparkles className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
          )}
          {generating ? "Generating summary…" : "Generate Summary"}
        </PrimaryButton>
      </StickyFooter>
    </div>
  );
}
