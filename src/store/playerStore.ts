import { create } from 'zustand';
import type { Player } from '@/types/player';
import type { Card } from '@/types/game';

interface PlayerStore {
  localPlayer: Player | null;
  hand: Card[];
  sessionId: string | null;

  setLocalPlayer: (player: Player) => void;
  setHand: (hand: Card[]) => void;
  addCards: (cards: Card[]) => void;
  removeCard: (cardId: string) => void;
  clearHand: () => void;
  setSessionId: (id: string) => void;
  updatePlayerName: (name: string) => void;
  updatePlayerAvatar: (avatar: string) => void;
  reset: () => void;
}

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  localPlayer: null,
  hand: [],
  sessionId: null,

  setLocalPlayer: (player) => set({ localPlayer: player }),

  setHand: (hand) => set({ hand }),

  addCards: (cards) =>
    set((state) => {
      const existingIds = new Set(state.hand.map((c) => c.id));
      const newCards = cards.filter((c) => !existingIds.has(c.id));
      return { hand: [...state.hand, ...newCards] };
    }),

  removeCard: (cardId) =>
    set((state) => ({
      hand: state.hand.filter((c) => c.id !== cardId),
    })),

  clearHand: () => set({ hand: [] }),

  setSessionId: (id) => set({ sessionId: id }),

  updatePlayerName: (name) => {
    const player = get().localPlayer;
    if (player) {
      set({ localPlayer: { ...player, name } });
    }
  },

  updatePlayerAvatar: (avatar) => {
    const player = get().localPlayer;
    if (player) {
      set({ localPlayer: { ...player, avatar } });
    }
  },

  reset: () =>
    set({
      localPlayer: null,
      hand: [],
      sessionId: null,
    }),
}));
