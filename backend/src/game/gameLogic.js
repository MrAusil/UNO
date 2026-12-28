const roomService = require('../services/roomService');
const UnoEngine = require('./unoEngine');
const { saveGameToDb } = require('../services/gameService');

// Handles logic flow combining Redis State and UNO Engine

const startGame = async (roomCode) => {
    const roomState = await roomService.getRoomState(roomCode);
    if (!roomState) {
        throw new Error('Room not found');
    }
    if (roomState.players.length < 2) {
        throw new Error('Not enough players to start');
    }

    roomState.status = 'In Game';

    const engine = new UnoEngine(roomState);
    engine.initializeGame();

    await roomService.updateRoomState(roomCode, roomState);
    return roomState;
};

const playCard = async (roomCode, playerId, cardOrId, chosenColor = null) => {
    const roomState = await roomService.getRoomState(roomCode);
    if (!roomState) {
        throw new Error('Room not found');
    }

    const engine = new UnoEngine(roomState);
    const result = engine.playCard(playerId, cardOrId, chosenColor);

    // Handle draw penalties and skips
    if (result.action && result.action.amount > 0) {
        engine.nextTurn();
        const nextPlayerObj = engine.getCurrentPlayer();
        if (nextPlayerObj) {
            const penaltyCards = engine.drawCard(nextPlayerObj.playerId, result.action.amount);
            result.penalizedPlayerId = nextPlayerObj.playerId;
            result.penaltyCards = penaltyCards;
        }
    } else if (result.nextPlayerSkip) {
        engine.nextTurn();
    }

    if (!result.gameOver) {
        engine.nextTurn();
    }

    await roomService.updateRoomState(roomCode, engine.roomState);

    if (result.gameOver) {
        await saveGameToDb(engine.roomState);
    }

    return { roomState: engine.roomState, result };
};

const drawCard = async (roomCode, playerId) => {
    const roomState = await roomService.getRoomState(roomCode);
    if (!roomState) {
        throw new Error('Room not found');
    }
    if (roomState.status !== 'In Game') {
        throw new Error('Game is not active');
    }

    const engine = new UnoEngine(roomState);

    // Check if it's player's turn
    const currentPlayer = engine.getCurrentPlayer();
    if (!currentPlayer || currentPlayer.playerId !== playerId) {
        throw new Error('Not your turn to draw');
    }

    const cards = engine.drawCard(playerId, 1);
    engine.nextTurn();

    await roomService.updateRoomState(roomCode, engine.roomState);
    return { roomState: engine.roomState, drawnCards: cards };
};

const callUno = async (roomCode, playerId) => {
    const roomState = await roomService.getRoomState(roomCode);
    if (!roomState) throw new Error('Room not found');
    if (roomState.status !== 'In Game') throw new Error('Game is not active');

    const player = roomState.players.find(p => p.playerId === playerId);
    if (!player) throw new Error('Player not found');
    if (player.hand.length > 2) throw new Error('Cannot call UNO yet');

    player.calledUNO = true;
    await roomService.updateRoomState(roomCode, roomState);
    return roomState;
};

const handleDisconnect = async (roomCode, playerId) => {
    const roomState = await roomService.getRoomState(roomCode);
    if (!roomState) return null;

    const player = roomState.players.find(p => p.playerId === playerId);
    if (player) {
        player.connected = false;
        await roomService.updateRoomState(roomCode, roomState);
    }
    return roomState;
};

const handleReconnect = async (roomCode, playerId) => {
    const roomState = await roomService.getRoomState(roomCode);
    if (!roomState) return null;

    const player = roomState.players.find(p => p.playerId === playerId);
    if (player) {
        player.connected = true;
        await roomService.updateRoomState(roomCode, roomState);
    }
    return roomState;
};

module.exports = {
    startGame,
    playCard,
    drawCard,
    callUno,
    handleDisconnect,
    handleReconnect
};
