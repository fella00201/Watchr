import { create } from 'zustand';

import type { Kind } from '@/types/media';

export type DeckFilter = 'all' | Kind;

type FiltersState = {
  deck: DeckFilter;
  setDeck: (f: DeckFilter) => void;
};

export const useFilters = create<FiltersState>((set) => ({
  deck: 'all',
  setDeck: (deck) => set({ deck }),
}));
