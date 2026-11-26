/**
 * Flashcards Service — generate a deck from a material and fetch it.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import { MOCK_CATALOG, MOCK_FLASHCARDS } from "@/content/mock/practice";
import { newId, readJSON, wait, writeJSON } from "@/lib/mockStore";
import ApiService from "./apiClient";
import { recordMockHistory } from "./practiceService";

const mockKey = (id) => `mock_deck_${id}`;

/**
 * @typedef {Object} Flashcard
 * @property {string} id
 * @property {string} front
 * @property {string} back
 * @property {string} explanation
 * @property {{label: string, materialId: string, page: number}|null} source
 *
 * @typedef {Object} Deck
 * @property {string} id
 * @property {string} materialTitle
 * @property {Flashcard[]} cards
 */

function toDeck(raw) {
  return {
    id: raw.id,
    materialTitle: raw.material_title,
    cards: raw.cards.map((c) => ({
      id: c.id,
      front: c.front,
      back: c.back,
      explanation: c.explanation ?? "",
      source: c.source ? { label: c.source.label, materialId: c.source.material_id, page: c.source.page } : null,
    })),
  };
}

function buildMockDeck(id, materialId, categories, count) {
  const material = MOCK_CATALOG.materials.find((m) => m.id === materialId) ?? MOCK_CATALOG.materials[1];
  const lecture = material.title.split(/\s[—-]\s/)[0];
  const cards = MOCK_FLASHCARDS.filter((c) => categories.includes(c.category))
    .slice(0, count)
    .map((c) => ({
      id: c.id,
      front: c.front,
      back: c.back,
      explanation: c.explanation,
      source: { label: `${lecture} · p. ${c.page}`, material_id: material.id, page: c.page },
    }));
  return { id, material_title: material.title, cards };
}

export const flashcardsService = {
  /**
   * @param {{materialId: string, categories: string[], count: number}} input
   * @returns {Promise<{id: string}>}
   */
  async generate({ materialId, categories, count }) {
    if (USE_MOCK_API) {
      await wait(1000);
      const id = newId("deck");
      const deck = buildMockDeck(id, materialId, categories, count);
      writeJSON(mockKey(id), deck);
      recordMockHistory({ id, kind: "flashcards", title: deck.material_title, score: null, total: deck.cards.length });
      return { id };
    }
    return ApiService.post(ENDPOINTS.flashcards.create, { material_id: materialId, categories, count });
  },

  /** @returns {Promise<Deck>} */
  async getDeck(id) {
    if (USE_MOCK_API) {
      await wait();
      return toDeck(
        readJSON(mockKey(id), null) ??
          buildMockDeck(id, "anndl-lec08-nn", ["concepts", "formulas", "examples", "exam"], 15)
      );
    }
    return toDeck(await ApiService.get(ENDPOINTS.flashcards.deck(id)));
  },
};

export default flashcardsService;
