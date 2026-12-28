'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getSocket } from '@/lib/socket';
import { useGameState } from '@/hooks/useGameState';
import { useGameStore } from '@/store/gameStore';
import { usePlayerStore } from '@/store/playerStore';
import { isWildCard, sortHand } from '@/utils/cardUtils';
import { Card } from '@/components/cards/Card';
import type { Card as CardType } from '@/types/game';

export function PlayerHand() {
  const { hand, isMyTurn, playableCardIds, gameState } = useGameState();
  const { setShowColorPicker } = useGameStore();
  const { removeCard } = usePlayerStore();
  const [playingCardId, setPlayingCardId] = useState<string | null>(null);
  const ackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setPlayingCardId(null);
    if (ackTimerRef.current) {
      clearTimeout(ackTimerRef.current);
      ackTimerRef.current = null;
    }
  }, [hand.length, isMyTurn]);

  useEffect(() => {
    return () => {
      if (ackTimerRef.current) clearTimeout(ackTimerRef.current);
    };
  }, []);

  const sortedHand = sortHand(hand);

  const handleCardClick = useCallback(
    async (card: CardType) => {
      if (!isMyTurn || !playableCardIds.includes(card.id)) return;
      if (playingCardId) return;

      if (isWildCard(card)) {
        setShowColorPicker(true, card.id);
        return;
      }

      const socket = getSocket();
      if (!socket.connected) return;

      setPlayingCardId(card.id);
      if (ackTimerRef.current) clearTimeout(ackTimerRef.current);
      ackTimerRef.current = setTimeout(() => {
        setPlayingCardId(null);
      }, 4000);

      socket.emit(
        'play_card',
        { roomCode: gameState.gameId || undefined, cardId: card.id },
        (response) => {
          if (ackTimerRef.current) {
            clearTimeout(ackTimerRef.current);
            ackTimerRef.current = null;
          }
          if (response.success) {
            removeCard(card.id);
          }
          setPlayingCardId(null);
        }
      );
    },
    [isMyTurn, playableCardIds, playingCardId, gameState.gameId, setShowColorPicker, removeCard]
  );

  if (hand.length === 0 && gameState.status === 'playing') return null;

  return (
    <div
      className="w-full flex flex-col items-center gap-3 py-4"
      aria-label="Your hand"
    >
      {/* Turn indicator */}
      {isMyTurn && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-uno-yellow text-sm font-display tracking-widest uppercase"
        >
          ✦ Your Turn ✦
        </motion.div>
      )}

      {/* Cards */}
      <div
        className="flex items-end justify-center gap-1 overflow-x-auto pb-2 max-w-full px-4 player-hand-mobile"
        role="list"
        aria-label={`Your ${hand.length} card${hand.length !== 1 ? 's' : ''}`}
      >
        <AnimatePresence mode="popLayout">
          {sortedHand.map((card, i) => {
            const isPlayable = isMyTurn && playableCardIds.includes(card.id);
            const isPlaying = playingCardId === card.id;

            return (
              <motion.div
                key={card.id}
                layout
                initial={{ scale: 0, y: 50, rotate: -10 }}
                animate={{
                  scale: isPlaying ? 0 : 1,
                  y: isPlaying ? -60 : 0,
                  rotate: 0,
                  opacity: isPlaying ? 0 : 1,
                }}
                exit={{ scale: 0, y: -60, opacity: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 400,
                  damping: 25,
                  delay: i * 0.03,
                }}
                style={{ zIndex: i }}
                role="listitem"
              >
                <Card
                  card={card}
                  isPlayable={isPlayable}
                  onClick={() => handleCardClick(card)}
                  size="md"
                  animate={false}
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Card count */}
      <div className="text-xs text-white/40 font-mono">
        {hand.length} card{hand.length !== 1 ? 's' : ''} in hand
      </div>
    </div>
  );
}
