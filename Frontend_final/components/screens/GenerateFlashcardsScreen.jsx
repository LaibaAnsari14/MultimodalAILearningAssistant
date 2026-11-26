"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, Layers, LoaderCircle } from "lucide-react";

import ROUTES from "@/config/routes";
import { FLASHCARD_CATEGORIES, FLASHCARD_COUNT } from "@/config/practiceOptions";
import flashcardsService from "@/services/flashcardsService";
import useStudyCatalog from "@/hooks/useStudyCatalog";

import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import StickyFooter from "@/components/ui/StickyFooter";
import ErrorState from "@/components/ui/ErrorState";
import SelectField from "@/components/form/SelectField";
import Checkbox from "@/components/form/Checkbox";

const DEFAULT_CATEGORIES = ["concepts", "formulas", "examples", "exam"];

/**
 * Screen: Generate flashcards (web view)
 * Material, categories to include, and number of cards (slider).
 */
export default function GenerateFlashcardsScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const catalog = useStudyCatalog();

  const [materialId, setMaterialId] = useState("");
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [count, setCount] = useState(FLASHCARD_COUNT.default);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (catalog.ready && !materialId) {
      setMaterialId(catalog.defaultMaterialId(params.get("material") ?? "anndl-lec08-nn", params.get("course")));
    }
  }, [catalog, materialId, params]);

  const toggleCategory = (value, on) =>
    setCategories((prev) => (on ? [...prev, value] : prev.filter((c) => c !== value)));

  const generate = async () => {
    if (!materialId || categories.length === 0 || generating) return;
    setGenerating(true);
    setError("");
    try {
      const { id } = await flashcardsService.generate({ materialId, categories, count });
      router.push(ROUTES.flashcardsStudy(id));
    } catch (err) {
      setError(err.message || "Couldn’t generate flashcards. Please try again.");
      setGenerating(false);
    }
  };

  const fill = ((count - FLASHCARD_COUNT.min) / (FLASHCARD_COUNT.max - FLASHCARD_COUNT.min)) * 100;

  return (
    <div className="max-w-[720px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 min-h-[calc(100vh-88px)] lg:min-h-screen flex flex-col">
      <PageHeader title="Generate flashcards" fallbackHref={ROUTES.practice} />

      {catalog.error && !catalog.ready ? (
        <ErrorState title="Couldn’t load your materials" message={catalog.error.message} onRetry={catalog.reload} />
      ) : (
        <div className="mt-4 flex-1 space-y-5 motion-safe:animate-fadeUp">
          <SelectField
            id="flashcards-material"
            label="Learning material"
            icon={FileText}
            options={catalog.materials.map((m) => ({ value: m.id, label: m.title }))}
            placeholder={catalog.ready ? "Choose a material" : "Loading…"}
            value={materialId}
            onChange={setMaterialId}
            disabled={generating}
          />

          <div>
            <p id="fc-categories" className="text-[12.5px] lg:text-[13.5px] font-semibold text-curio-ink">
              Include categories
            </p>
            <Card
              role="group"
              aria-labelledby="fc-categories"
              className="mt-2 px-3 py-3 space-y-3 shadow-[0_8px_24px_-14px_rgba(27,29,74,0.18)]"
            >
              {FLASHCARD_CATEGORIES.map((c) => (
                <Checkbox
                  key={c.value}
                  label={c.label}
                  checked={categories.includes(c.value)}
                  onChange={(on) => toggleCategory(c.value, on)}
                  disabled={generating}
                />
              ))}
            </Card>
            {categories.length === 0 && (
              <p className="mt-1.5 text-[12px] text-red-500">Choose at least one category.</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="fc-count" className="text-[12.5px] lg:text-[13.5px] font-semibold text-curio-ink">
                Number of cards
              </label>
              <span className="px-2.5 py-0.5 rounded-full bg-[#E1E3FA] text-curio-accent text-[10.5px] font-bold uppercase tracking-wide">
                {count} cards
              </span>
            </div>
            <input
              id="fc-count"
              type="range"
              min={FLASHCARD_COUNT.min}
              max={FLASHCARD_COUNT.max}
              step={FLASHCARD_COUNT.step}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              disabled={generating}
              className="cc-range mt-3 w-full"
              style={{ "--fill": `${fill}%` }}
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-curio-muted" aria-hidden="true">
              <span>{FLASHCARD_COUNT.min}</span>
              <span>{FLASHCARD_COUNT.max}</span>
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
          disabled={!materialId || categories.length === 0 || generating}
          className="!h-[48px] lg:!h-[52px] inline-flex items-center justify-center gap-2.5"
        >
          {generating ? (
            <LoaderCircle className="w-[18px] h-[18px] animate-spin" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Layers className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
          )}
          {generating ? "Generating flashcards…" : `Generate ${count} flashcards`}
        </PrimaryButton>
      </StickyFooter>
    </div>
  );
}
