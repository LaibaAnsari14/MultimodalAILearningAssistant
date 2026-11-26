/**
 * Search Service — query search + the student's recent searches.
 * Mock mode searches a local catalogue and keeps recents in localStorage.
 */

import { ENDPOINTS, USE_MOCK_API } from "@/config/api";
import { MOCK_CATALOGUE, MOCK_RECENT_SEARCHES } from "@/content/mock/search";
import ApiService from "./apiClient";

const MAX_RECENTS = 5;
const MOCK_RECENTS_KEY = "mock_recent_searches";
const MOCK_PREVIEW_LIMIT = 2;
const MOCK_DELAY_MS = 250;

/**
 * @typedef {Object} SearchResultItem
 * @property {string} id
 * @property {string} title
 * @property {string} subtitle
 * @property {"pdf"|"note"|"audio"|"video"|"slides"} type
 *
 * @typedef {Object} SearchResultGroup
 * @property {string} id
 * @property {string} label
 * @property {number} total
 * @property {SearchResultItem[]} items
 */

// ---------- mock helpers ----------
function readMockRecents() {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem(MOCK_RECENTS_KEY);
  if (stored === null) return MOCK_RECENT_SEARCHES; // seed on first visit
  try {
    return JSON.parse(stored);
  } catch {
    return [];
  }
}

function writeMockRecents(list) {
  localStorage.setItem(MOCK_RECENTS_KEY, JSON.stringify(list));
}

async function mockSearch(query) {
  await new Promise((res) => setTimeout(res, MOCK_DELAY_MS));
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = MOCK_CATALOGUE.filter((m) => {
    const haystack = `${m.title} ${m.subtitle} ${m.keywords}`.toLowerCase();
    return terms.every((t) => haystack.includes(t));
  });

  if (matches.length === 0) return { groups: [] };
  return {
    groups: [
      {
        id: "materials",
        label: "Lecture materials",
        total: matches.length,
        items: matches.slice(0, MOCK_PREVIEW_LIMIT).map(({ keywords, ...item }) => item),
      },
    ],
  };
}

// ---------- public API ----------
export const searchService = {
  /** @returns {Promise<SearchResultGroup[]>} */
  async search(query) {
    const q = query.trim();
    if (!q) return [];
    const raw = USE_MOCK_API ? await mockSearch(q) : await ApiService.get(ENDPOINTS.search.query(q));
    return (raw.groups ?? []).map((g) => ({
      id: g.id,
      label: g.label,
      total: g.total ?? g.items?.length ?? 0,
      items: (g.items ?? []).map((i) => ({ id: i.id, title: i.title, subtitle: i.subtitle ?? "", type: i.type })),
    }));
  },

  /** @returns {Promise<string[]>} newest first */
  async getRecent() {
    if (USE_MOCK_API) return readMockRecents();
    const raw = await ApiService.get(ENDPOINTS.search.recent);
    return raw.map((r) => r.query);
  },

  async addRecent(query) {
    const q = query.trim();
    if (!q) return;
    if (USE_MOCK_API) {
      const next = [q, ...readMockRecents().filter((r) => r.toLowerCase() !== q.toLowerCase())];
      writeMockRecents(next.slice(0, MAX_RECENTS));
      return;
    }
    await ApiService.post(ENDPOINTS.search.recent, { query: q });
  },

  async clearRecent() {
    if (USE_MOCK_API) {
      writeMockRecents([]);
      return;
    }
    await ApiService.request(ENDPOINTS.search.recent, { method: "DELETE" });
  },
};

export default searchService;
