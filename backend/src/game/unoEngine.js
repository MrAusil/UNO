const generateDeck = require('../utils/deckGenerator');
const shuffle = require('../utils/shuffle');
const isValidPlay = require('../utils/cardValidator');

const getCardPoints = (card) => {
    const num = Number.parseInt(card.value, 10);
    if (!Number.isNaN(num)) return num;
    if (card.value === 'skip' || card.value === 'reverse' || card.value === 'draw_two') return 20;
    if (card.value === 'wild' || card.value === 'wild_draw_four') return 50;
    return 0;
};

class UnoEngine {
    constructor(roomState) {
        if (!roomState) {
            throw new Error('Room state is required');
        }
        this.roomState = roomState;
        if (!this.roomState.gameState) {
            this.roomState.gameState = this._createInitialGameState();
        }
    }

    _createInitialGameState(round = 1) {
        return {
            deck: [],
            discardPile: [],
            currentPlayerIndex: 0,
            direction: 1, // 1 for clockwise, -1 for counter-clockwise
            currentColor: null,
            startTime: Date.now(),
            endTime: null,
            winner: null,
            totalMoves: 0,
            round
        };
    }

    initializeGame() {
        const prevRound = this.roomState.gameState?.round || 0;
        const nextRound = this.roomState.status === 'Finished' ? prevRound + 1 : 1;
        this.roomState.gameState = this._createInitialGameState(nextRound);

        let deck = shuffle(generateDeck());

        // Deal 7 cards to each player
        this.roomState.players.forEach(player => {
            player.hand = deck.splice(0, 7);
            player.calledUNO = false;
            player.connected = player.connected !== false;
            if (typeof player.score !== 'number') {
                player.score = 0;
            }
        });

        // Draw a colored starting card so currentColor is always valid on turn 1
        let firstCard = deck.pop();
        let guard = 0;
        while (firstCard && firstCard.color === 'wild' && guard < deck.length + 1) {
            deck.unshift(firstCard);
            deck = shuffle(deck);
            firstCard = deck.pop();
            guard++;
        }

        this.roomState.gameState.deck = deck;
        this.roomState.gameState.discardPile = firstCard ? [firstCard] : [];
        this.roomState.gameState.currentColor = firstCard && firstCard.color !== 'wild' ? firstCard.color : 'red';

        if (firstCard?.value === 'reverse') {
            this.roomState.gameState.direction = -1;
            this.nextTurn();
        } else if (firstCard?.value === 'skip') {
            this.nextTurn();
        } else if (firstCard?.value === 'draw_two') {
            const firstPlayer = this.getCurrentPlayer();
            if (firstPlayer) {
                this.drawCard(firstPlayer.playerId, 2);
            }
            this.nextTurn();
        }

        return this.roomState;
    }

    getCurrentPlayer() {
        if (!this.roomState.players.length) return null;
        if (this.roomState.gameState.currentPlayerIndex >= this.roomState.players.length) {
            this.roomState.gameState.currentPlayerIndex = 0;
        }
        return this.roomState.players[this.roomState.gameState.currentPlayerIndex];
    }

    nextTurn() {
        const playerCount = this.roomState.players.length;
        if (playerCount === 0) return;

        let { currentPlayerIndex, direction } = this.roomState.gameState;
        currentPlayerIndex = (currentPlayerIndex + direction) % playerCount;
        if (currentPlayerIndex < 0) currentPlayerIndex += playerCount;

        this.roomState.gameState.currentPlayerIndex = currentPlayerIndex;
    }

    drawCard(playerId, quantity = 1) {
        const playerIndex = this.roomState.players.findIndex(p => p.playerId === playerId);
        if (playerIndex === -1) throw new Error('Player not found');
        const player = this.roomState.players[playerIndex];

        const drawnCards = [];
        for (let i = 0; i < quantity; i++) {
            if (this.roomState.gameState.deck.length === 0) {
                if (this.roomState.gameState.discardPile.length > 1) {
                    const topCard = this.roomState.gameState.discardPile.pop();
                    this.roomState.gameState.deck = shuffle(this.roomState.gameState.discardPile);
                    this.roomState.gameState.discardPile = topCard ? [topCard] : [];
                } else {
                    break;
                }
            }
            if (this.roomState.gameState.deck.length > 0) {
                const card = this.roomState.gameState.deck.pop();
                player.hand.push(card);
                drawnCards.push(card);
            }
        }

        if (drawnCards.length > 0 || player.hand.length > 1) {
            player.calledUNO = false;
        }

        return drawnCards;
    }

    playCard(playerId, cardOrId, chosenColor = null) {
        if (this.roomState.status !== 'In Game') {
            throw new Error('Game is not active');
        }

        const player = this.getCurrentPlayer();
        if (!player || player.playerId !== playerId) {
            throw new Error('Not your turn');
        }

        const targetCardId = typeof cardOrId === 'string' ? cardOrId : cardOrId?.id;
        if (!targetCardId) {
            throw new Error('Card ID is required');
        }

        // Look up the authoritative server card in the player's hand
        const cardIndex = player.hand.findIndex(c => c.id === targetCardId);
        if (cardIndex === -1) {
            throw new Error('Card not in hand');
        }
        const cardToPlay = player.hand[cardIndex];

        const topCard = this.roomState.gameState.discardPile[this.roomState.gameState.discardPile.length - 1];
        const currentColor = this.roomState.gameState.currentColor;

        if (!isValidPlay(cardToPlay, topCard, currentColor)) {
            throw new Error('Invalid card played');
        }

        if (cardToPlay.color === 'wild') {
            const isWinningPlay = player.hand.length === 1;
            if (!isWinningPlay && !isValidPlay.VALID_WILD_COLORS.includes(chosenColor)) {
                throw new Error('A valid color choice is required for wild cards');
            }
        }

        // Remove card from hand and update discard pile
        player.hand.splice(cardIndex, 1);
        this.roomState.gameState.discardPile.push(cardToPlay);
        this.roomState.gameState.currentColor =
            cardToPlay.color !== 'wild'
                ? cardToPlay.color
                : (isValidPlay.VALID_WILD_COLORS.includes(chosenColor) ? chosenColor : 'red');
        this.roomState.gameState.totalMoves++;

        if (player.hand.length >= 2) {
            player.calledUNO = false;
        }

        // Check win condition
        if (player.hand.length === 0) {
            const roundPoints = this.roomState.players.reduce((sum, p) => {
                if (p.playerId === player.playerId) return sum;
                return sum + p.hand.reduce((handSum, c) => handSum + getCardPoints(c), 0);
            }, 0);
            player.score = (player.score || 0) + roundPoints;

            this.roomState.status = 'Finished';
            this.roomState.gameState.winner = {
                playerId: player.playerId,
                username: player.username,
                avatar: player.avatar
            };
            this.roomState.gameState.endTime = Date.now();
            return { cardPlayed: cardToPlay, gameOver: true };
        }

        // Handle special cards
        let action = null;
        let nextPlayerSkip = false;

        if (cardToPlay.value === 'reverse') {
            this.roomState.gameState.direction *= -1;
            if (this.roomState.players.length === 2) {
                nextPlayerSkip = true;
            }
        } else if (cardToPlay.value === 'skip') {
            nextPlayerSkip = true;
        } else if (cardToPlay.value === 'draw_two') {
            action = { type: 'draw', amount: 2 };
            nextPlayerSkip = true;
        } else if (cardToPlay.value === 'wild_draw_four') {
            action = { type: 'wild_draw_four', amount: 4 };
            nextPlayerSkip = true;
        } else if (cardToPlay.color === 'wild') {
            action = { type: 'wild', amount: 0 };
        }

        return { cardPlayed: cardToPlay, gameOver: false, action, nextPlayerSkip };
    }

    applyPenalty(playerId) {
        return this.drawCard(playerId, 2);
    }
}

module.exports = UnoEngine;
