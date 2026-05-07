const startBtn = document.getElementById('startBtn');
const hintBtn = document.getElementById('hintBtn');
const saveBtn = document.getElementById('saveBtn');
const loadBtn = document.getElementById('loadBtn');
const resetBtn = document.getElementById('resetBtn');
const backBtn = document.getElementById('backBtn');
const messageArea = document.getElementById('messageArea');
const gameBoard = document.getElementById('gameBoard');
const logArea = document.getElementById('logArea');
const displayPlayer = document.getElementById('displayPlayer');
const displayMoves = document.getElementById('displayMoves');
const displayMatches = document.getElementById('displayMatches');
const displayPairsLeft = document.getElementById('displayPairsLeft');
const displayScore = document.getElementById('displayScore');
const displayTime = document.getElementById('displayTime');
const displayBoardSize = document.getElementById('displayBoardSize');
const displayDifficulty = document.getElementById('displayDifficulty');
const displayTheme = document.getElementById('displayTheme');
const displayBestScore = document.getElementById('displayBestScore');

class Player {
  constructor(name) {
    this.name = name;
    this.score = 0;
  }
}

class Card {
  constructor(id, value) {
    this.id = id;
    this.value = value;
    this.isMatched = false;
    this.isFlipped = false;
  }

  matches(otherCard) {
    return otherCard && this.value === otherCard.value;
  }
}

const themeValues = {
  numbers: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18'],
  letters: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'],
  symbols: ['★', '☀', '☁', '☂', '♠', '♣', '♥', '♦', '♪', '♫', '✓', '✕', '⚡', '⚽', '✈', '☕', '⚓', '⏰'],
};

const difficultySettings = {
  easy: { flipBackDelay: 1200, hintReveal: 1200, scoreMultiplier: 1.1 },
  medium: { flipBackDelay: 900, hintReveal: 900, scoreMultiplier: 1.0 },
  hard: { flipBackDelay: 600, hintReveal: 700, scoreMultiplier: 0.9 },
};

let player;
let gameState = {
  boardSize: '4x4',
  difficulty: 'medium',
  theme: 'numbers',
  showTimer: true,
  enableHints: false,
  shuffleAnimation: true,
  cards: [],
  selectedIds: [],
  matchedPairs: 0,
  moves: 0,
  score: 0,
  elapsedTime: 0,
  timerId: null,
  startTime: null,
  boardLocked: false,
  gameLog: [],
};

function setCookie(name, value, days) {
  const expires = new Date();
  expires.setDate(expires.getDate() + days);
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${expires.toUTCString()};path=/`;
}

function getCookie(name) {
  const cookieParts = document.cookie.split(';').map((item) => item.trim());
  const found = cookieParts.find((item) => item.startsWith(`${name}=`));
  return found ? decodeURIComponent(found.split('=')[1]) : '';
}

function getBestScore() {
  const best = Number(getCookie('bestScore'));
  return Number.isFinite(best) && best > 0 ? best : null;
}

function updateBestScore(newScore) {
  const currentBest = getBestScore();
  if (currentBest === null || newScore > currentBest) {
    setCookie('bestScore', String(newScore), 365);
    displayBestScore.textContent = String(newScore);
    logAction(`New best score saved: ${newScore}`);
  }
}

function logAction(text) {
  const timeLabel = new Date().toLocaleTimeString();
  gameState.gameLog.unshift(`${timeLabel} - ${text}`);
  if (gameState.gameLog.length > 12) {
    gameState.gameLog.pop();
  }
  renderLog();
}

function renderLog() {
  logArea.innerHTML = '';
  gameState.gameLog.forEach((entry) => {
    const entryNode = document.createElement('div');
    entryNode.className = 'log-entry';
    entryNode.textContent = entry;
    logArea.appendChild(entryNode);
  });
}

function formatTime(seconds) {
  return `${Math.floor(seconds)} s`;
}

function updateDisplay() {
  displayPlayer.textContent = player.name;
  displayMoves.textContent = String(gameState.moves);
  displayMatches.textContent = String(gameState.matchedPairs);
  const pairCount = getPairCount();
  displayPairsLeft.textContent = String(pairCount - gameState.matchedPairs);
  displayScore.textContent = String(gameState.score);
  player.score = gameState.score;
  displayTime.textContent = formatTime(gameState.elapsedTime);
  displayBoardSize.textContent = gameState.boardSize;
  displayDifficulty.textContent = capitalize(gameState.difficulty);
  displayTheme.textContent = capitalize(gameState.theme);
  const timeStatBox = displayTime.closest('.stat-box');
  if (timeStatBox) {
    timeStatBox.style.display = gameState.showTimer ? '' : 'none';
  }
  const best = getBestScore();
  displayBestScore.textContent = best === null ? '-' : String(best);
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function getPairCount() {
  return gameState.boardSize === '6x6' ? 18 : gameState.boardSize === '4x5' ? 10 : 8;
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

function buildNewDeck() {
  const pairCount = getPairCount();
  const values = themeValues[gameState.theme].slice(0, pairCount);
  const pairValues = [...values, ...values];
  shuffleArray(pairValues);
  gameState.cards = pairValues.map((value, index) => new Card(index, value));
}

function renderBoard() {
  gameBoard.innerHTML = '';
  gameBoard.className = `game-board board-${gameState.boardSize}`;

  gameState.cards.forEach((card) => {
    const cardElement = document.createElement('button');
    cardElement.type = 'button';
    cardElement.className = 'memory-card';
    cardElement.dataset.cardId = String(card.id);
    cardElement.textContent = card.isFlipped || card.isMatched ? card.value : '';

    if (card.isFlipped) {
      cardElement.classList.add('flipped');
    }
    if (card.isMatched) {
      cardElement.classList.add('matched');
      cardElement.disabled = true;
    }

    cardElement.addEventListener('click', () => handleCardClick(card.id));
    gameBoard.appendChild(cardElement);
  });
}

function handleCardClick(cardId) {
  if (gameState.boardLocked) {
    return;
  }

  const card = gameState.cards.find((item) => item.id === cardId);
  if (!card || card.isFlipped || card.isMatched) {
    return;
  }

  card.isFlipped = true;
  gameState.selectedIds.push(cardId);
  updateBoardView();

  if (gameState.selectedIds.length === 2) {
    gameState.moves += 1;
    const selected = gameState.selectedIds.map((id) => gameState.cards.find((cardItem) => cardItem.id === id));
    const [first, second] = selected;

    if (first.matches(second)) {
      first.isMatched = true;
      second.isMatched = true;
      gameState.matchedPairs += 1;
      const earned = Math.floor(20 * difficultySettings[gameState.difficulty].scoreMultiplier);
      gameState.score += earned;
      logAction(`Matched ${first.value} and ${second.value}: +${earned} points`);
      gameState.selectedIds = [];
      updateScoreAndBoard();
      checkGameComplete();
    } else {
      gameState.boardLocked = true;
      updateScoreAndBoard();
      setTimeout(() => {
        first.isFlipped = false;
        second.isFlipped = false;
        gameState.selectedIds = [];
        gameState.boardLocked = false;
        updateBoardView();
      }, difficultySettings[gameState.difficulty].flipBackDelay);
      logAction(`Mismatch: ${first.value} and ${second.value}`);
    }
    saveSessionState();
  }
}

function updateBoardView() {
  const cardButtons = Array.from(gameBoard.children);
  cardButtons.forEach((button) => {
    const cardId = Number(button.dataset.cardId);
    const card = gameState.cards.find((item) => item.id === cardId);
    if (!card) {
      return;
    }
    button.textContent = card.isFlipped || card.isMatched ? card.value : '';
    button.classList.toggle('flipped', card.isFlipped || card.isMatched);
    button.classList.toggle('matched', card.isMatched);
    button.disabled = card.isMatched;
  });
}

function updateScoreAndBoard() {
  updateDisplay();
  renderBoard();
}

function startTimer() {
  clearInterval(gameState.timerId);
  gameState.startTime = Date.now();
  gameState.timerId = setInterval(() => {
    gameState.elapsedTime = (Date.now() - gameState.startTime) / 1000;
    displayTime.textContent = formatTime(gameState.elapsedTime);
  }, 500);
}

function stopTimer() {
  clearInterval(gameState.timerId);
  gameState.timerId = null;
}

function startGame() {
  if (!player || !player.name) {
    alert('Player name missing. Returning to settings.');
    window.location.href = 'index.html';
    return;
  }

  gameState.matchedPairs = 0;
  gameState.moves = 0;
  gameState.score = 0;
  gameState.selectedIds = [];
  gameState.elapsedTime = 0;
  gameState.boardLocked = false;
  gameState.gameLog = [];
  buildNewDeck();
  renderBoard();
  updateDisplay();
  startTimer();
  if (gameState.shuffleAnimation) {
    gameBoard.classList.add('shuffling');
    setTimeout(() => gameBoard.classList.remove('shuffling'), 600);
  }
  messageArea.textContent = 'Game started. Flip cards to find matches.';
  logAction('Game started');
  saveSessionState();
}

function showHint() {
  if (!gameState.enableHints) {
    alert('Hints are disabled in the current settings.');
    return;
  }

  const hiddenCards = gameState.cards.filter((card) => !card.isFlipped && !card.isMatched);
  if (hiddenCards.length < 2) {
    return;
  }

  const randomIndex = Math.floor(Math.random() * hiddenCards.length);
  const hintCard = hiddenCards[randomIndex];
  hintCard.isFlipped = true;
  updateBoardView();
  gameBoard.classList.add('shuffling');
  setTimeout(() => {
    hintCard.isFlipped = false;
    updateBoardView();
    gameBoard.classList.remove('shuffling');
  }, difficultySettings[gameState.difficulty].hintReveal);
  logAction(`Hint revealed card ${hintCard.value}`);
}

function resetGame() {
  const confirmed = confirm('Do you want to reset the current game?');
  if (!confirmed) {
    return;
  }

  stopTimer();
  gameState.selectedIds = [];
  buildNewDeck();
  gameState.matchedPairs = 0;
  gameState.moves = 0;
  gameState.score = 0;
  gameState.elapsedTime = 0;
  gameState.gameLog = [];
  renderBoard();
  updateDisplay();
  messageArea.textContent = 'Game has been reset. Press Start Game to play again.';
  logAction('Game reset');
  sessionStorage.removeItem('memoryGameSession');
}

function loadSettingsFromStorage() {
  const saved = localStorage.getItem('memoryGameSettings');
  if (!saved) {
    return null;
  }
  return JSON.parse(saved);
}

function initializeFromSettings() {
  const savedSettings = loadSettingsFromStorage();
  if (!savedSettings) {
    return;
  }

  gameState.boardSize = savedSettings.boardSize || gameState.boardSize;
  gameState.difficulty = savedSettings.difficulty || gameState.difficulty;
  gameState.theme = savedSettings.theme || gameState.theme;
  gameState.showTimer = savedSettings.showTimer;
  gameState.enableHints = savedSettings.enableHints;
  gameState.shuffleAnimation = savedSettings.shuffleAnimation;
  player = new Player(savedSettings.playerName || getCookie('playerName') || 'Guest');
}

function saveSessionState() {
  const stateToSave = {
    ...gameState,
    playerName: player.name,
    cards: gameState.cards.map((card) => ({ id: card.id, value: card.value, isMatched: card.isMatched, isFlipped: card.isFlipped })),
    timerId: null,
  };
  sessionStorage.setItem('memoryGameSession', JSON.stringify(stateToSave));
}

function checkGameComplete() {
  if (gameState.matchedPairs === getPairCount()) {
    stopTimer();
    const finalBonus = Math.max(0, 100 - Math.floor(gameState.elapsedTime));
    gameState.score += finalBonus;
    updateDisplay();
    updateBestScore(gameState.score);
    alert(`Well done, ${player.name}! You finished the game in ${formatTime(gameState.elapsedTime)} with ${gameState.moves} moves.`);
    messageArea.textContent = 'Game complete! Save the session or reset to play again.';
    logAction(`Game complete with score ${gameState.score}`);
    saveSessionState();
  }
}

function restoreDeckFromSession(stateCards) {
  gameState.cards = stateCards.map((cardData) => {
    const card = new Card(cardData.id, cardData.value);
    card.isMatched = cardData.isMatched;
    card.isFlipped = cardData.isFlipped;
    return card;
  });
}

function loadSessionState() {
  const saved = sessionStorage.getItem('memoryGameSession');
  if (!saved) {
    alert('No saved session found.');
    return;
  }

  const loadedState = JSON.parse(saved);
  gameState = {
    ...gameState,
    ...loadedState,
    timerId: null,
    boardLocked: false,
    cards: [],
  };
  restoreDeckFromSession(loadedState.cards || []);
  player = new Player(loadedState.playerName || player.name);
  updateDisplay();
  renderBoard();
  messageArea.textContent = 'Loaded saved session. Continue your match game.';
  logAction('Saved session loaded');
}

function initializePage() {
  initializeFromSettings();
  if (!player) {
    player = new Player(getCookie('playerName') || 'Guest');
  }
  updateDisplay();
  messageArea.textContent = 'Click Start Game to begin using the selected settings.';
  renderBoard();
  const best = getBestScore();
  displayBestScore.textContent = best === null ? '-' : String(best);
}

startBtn.addEventListener('click', startGame);
hintBtn.addEventListener('click', showHint);
saveBtn.addEventListener('click', () => {
  saveSessionState();
  alert('Game session saved to session storage.');
  logAction('Session saved');
});
loadBtn.addEventListener('click', loadSessionState);
resetBtn.addEventListener('click', resetGame);
backBtn.addEventListener('click', () => {
  const confirmed = confirm('Return to settings page? Your current progress will remain saved in session storage.');
  if (confirmed) {
    window.location.href = 'index.html';
  }
});

window.addEventListener('DOMContentLoaded', initializePage);
