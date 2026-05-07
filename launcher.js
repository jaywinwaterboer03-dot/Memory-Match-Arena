const setupForm = document.getElementById('setupForm');
const playerNameInput = document.getElementById('playerName');
const boardSizeSelect = document.getElementById('boardSize');
const difficultySelect = document.getElementById('difficulty');
const themeRadios = document.querySelectorAll('input[name="theme"]');
const showTimerCheckbox = document.getElementById('showTimer');
const enableHintsCheckbox = document.getElementById('enableHints');
const shuffleAnimationCheckbox = document.getElementById('shuffleAnimation');
const previewText = document.getElementById('previewText');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const loadSettingsBtn = document.getElementById('loadSettingsBtn');
const resetSettingsBtn = document.getElementById('resetSettingsBtn');

const defaultSettings = {
  playerName: '',
  boardSize: '4x4',
  difficulty: 'medium',
  theme: 'numbers',
  showTimer: true,
  enableHints: false,
  shuffleAnimation: true,
};

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function getSelectedTheme() {
  return Array.from(themeRadios).find((radio) => radio.checked).value;
}

function getCurrentSettings() {
  return {
    playerName: playerNameInput.value.trim(),
    boardSize: boardSizeSelect.value,
    difficulty: difficultySelect.value,
    theme: getSelectedTheme(),
    showTimer: showTimerCheckbox.checked,
    enableHints: enableHintsCheckbox.checked,
    shuffleAnimation: shuffleAnimationCheckbox.checked,
  };
}

function formatPreview(settings) {
  const nameText = settings.playerName || 'Guest';
  const hintsText = settings.enableHints ? 'On' : 'Off';
  const timerText = settings.showTimer ? 'On' : 'Off';
  const shuffleText = settings.shuffleAnimation ? 'On' : 'Off';

  return `${nameText} · ${settings.boardSize} · ${capitalize(settings.difficulty)} · ${capitalize(settings.theme)} · Timer: ${timerText} · Hints: ${hintsText} · Shuffle: ${shuffleText}`;
}

function updatePreview() {
  const settings = getCurrentSettings();
  previewText.textContent = formatPreview(settings);
}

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

function saveSettings() {
  const settings = getCurrentSettings();
  localStorage.setItem('memoryGameSettings', JSON.stringify(settings));
  if (settings.playerName) {
    setCookie('playerName', settings.playerName, 365);
  }
  alert('Settings have been saved.');
}

function loadSettings() {
  const saved = localStorage.getItem('memoryGameSettings');
  if (!saved) {
    alert('No saved settings found.');
    return;
  }

  const settings = JSON.parse(saved);
  playerNameInput.value = settings.playerName || '';
  boardSizeSelect.value = settings.boardSize || defaultSettings.boardSize;
  difficultySelect.value = settings.difficulty || defaultSettings.difficulty;
  showTimerCheckbox.checked = settings.showTimer;
  enableHintsCheckbox.checked = settings.enableHints;
  shuffleAnimationCheckbox.checked = settings.shuffleAnimation;

  themeRadios.forEach((radio) => {
    radio.checked = radio.value === settings.theme;
  });

  updatePreview();
  alert('Saved settings have been loaded.');
}

function resetSettings() {
  const confirmed = confirm('Reset settings to defaults?');
  if (!confirmed) {
    return;
  }

  playerNameInput.value = defaultSettings.playerName;
  boardSizeSelect.value = defaultSettings.boardSize;
  difficultySelect.value = defaultSettings.difficulty;
  showTimerCheckbox.checked = defaultSettings.showTimer;
  enableHintsCheckbox.checked = defaultSettings.enableHints;
  shuffleAnimationCheckbox.checked = defaultSettings.shuffleAnimation;
  themeRadios.forEach((radio) => {
    radio.checked = radio.value === defaultSettings.theme;
  });

  updatePreview();
  alert('Settings have been reset.');
}

function openGameWindow(event) {
  event.preventDefault();
  let settings = getCurrentSettings();

  if (!settings.playerName) {
    const nameResponse = prompt('Enter your player name before starting the game:');
    if (nameResponse !== null) {
      settings.playerName = nameResponse.trim();
      playerNameInput.value = settings.playerName;
    }
  }

  if (!settings.playerName) {
    alert('Player name is required to open the game window.');
    return;
  }

  saveSettings();
  localStorage.setItem('memoryGameSettings', JSON.stringify(settings));
  localStorage.setItem('memoryGameLaunchTime', Date.now().toString());
  window.open('game.html', 'MemoryMatchGame', 'width=1100,height=900');
}

function populateFromSavedSettings() {
  const savedSettings = localStorage.getItem('memoryGameSettings');
  const cookieName = getCookie('playerName');

  if (savedSettings) {
    const settings = JSON.parse(savedSettings);
    playerNameInput.value = settings.playerName || cookieName || '';
    boardSizeSelect.value = settings.boardSize || defaultSettings.boardSize;
    difficultySelect.value = settings.difficulty || defaultSettings.difficulty;
    showTimerCheckbox.checked = settings.showTimer;
    enableHintsCheckbox.checked = settings.enableHints;
    shuffleAnimationCheckbox.checked = settings.shuffleAnimation;
    themeRadios.forEach((radio) => {
      radio.checked = radio.value === settings.theme;
    });
    updatePreview();
    return;
  }

  if (cookieName) {
    playerNameInput.value = cookieName;
  }

  updatePreview();
}

setupForm.addEventListener('submit', openGameWindow);
playerNameInput.addEventListener('input', updatePreview);
boardSizeSelect.addEventListener('change', updatePreview);
difficultySelect.addEventListener('change', updatePreview);
themeRadios.forEach((radio) => radio.addEventListener('change', updatePreview));
showTimerCheckbox.addEventListener('change', updatePreview);
enableHintsCheckbox.addEventListener('change', updatePreview);
shuffleAnimationCheckbox.addEventListener('change', updatePreview);
saveSettingsBtn.addEventListener('click', saveSettings);
loadSettingsBtn.addEventListener('click', loadSettings);
resetSettingsBtn.addEventListener('click', resetSettings);

populateFromSavedSettings();
