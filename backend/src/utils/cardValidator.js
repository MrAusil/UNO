const VALID_WILD_COLORS = ['red', 'yellow', 'green', 'blue'];

/**
 * Validates if played card is allowed based on the top card of the discard pile.
 * @param playedCard - Card player attempts to play
 * @param topCard - Current top card on discard pile
 * @param currentColor - The currently active color (important for wild cards)
 */
const isValidPlay = (playedCard, topCard, currentColor) => {
    if (!playedCard || !topCard) return false;

    // Wild cards can always be played
    if (playedCard.color === 'wild') return true;

    // If top card is wild and no color has been selected yet, allow any card
    if (topCard.color === 'wild' && !currentColor) return true;

    // If colors match (or match the active declared color from a previous Wild)
    if (playedCard.color === currentColor) return true;

    // If values match (e.g., played a Red 5 on a Blue 5, or Red Skip on Blue Skip)
    if (playedCard.value === topCard.value) return true;

    return false;
};

isValidPlay.VALID_WILD_COLORS = VALID_WILD_COLORS;

module.exports = isValidPlay;
