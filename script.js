const startingCoins = 100;
const spinCost = 10;
const dayMs = 24 * 60 * 60 * 1000;

const levels = [
  { id: 1, name: "Classic Lights", cost: 0, multiplier: 1, symbols: ["\u{1F352}", "\u{1F34B}", "\u2B50", "\u{1F48E}", "7\uFE0F\u20E3"], note: "Steady classic payouts" },
  { id: 2, name: "Coral Cove", cost: 200, multiplier: 1.5, symbols: ["\u{1F41A}", "\u{1F420}", "\u{1F30A}", "\u{1F9AA}", "\u{1F419}"], note: "Ocean symbols and stronger wins" },
  { id: 3, name: "Neon Night", cost: 500, multiplier: 2, symbols: ["\u{1F525}", "\u2728", "\u{1F31C}", "\u{1F48E}", "\u{1F308}"], note: "Flashy theme with double rewards" },
  { id: 4, name: "Royal Vault", cost: 1000, multiplier: 3, symbols: ["\u{1F451}", "\u{1F48D}", "\u{1FA99}", "\u{1F947}", "\u{1F48E}"], note: "High-stakes royal multiplier" },
  { id: 5, name: "Galaxy Crown", cost: 2000, multiplier: 5, symbols: ["\u{1FA90}", "\u{1F680}", "\u{1F31F}", "\u{1F6F8}", "\u{1F52E}"], note: "Top-tier cosmic rewards" }
];

const baseUpgradeConfigs = {
  house: { label: "House", costs: [120, 260, 520], visualNames: ["Tent", "Villa", "Sky Home"] },
  casino: { label: "Casino", costs: [250, 600, 1200], bonusPerLevel: 0.15 },
  vault: { label: "Vault", costs: [180, 420, 900], capIncrease: 1500 }
};

const storageKeys = {
  coins: "slot-coins",
  activePowerUp: "slot-active-power-up",
  lastRewardClaim: "slot-last-reward-claim",
  lastWheelSpin: "slot-last-wheel-spin",
  unlockedLevels: "slot-unlocked-levels",
  currentLevel: "slot-current-level",
  upgrades: "slot-base-upgrades"
};

const powerUpDetails = {
  none: { label: "None" },
  doubleWin: { label: "Double Win" },
  luckySpin: { label: "Lucky Spin" },
  jackpotBoost: { label: "Jackpot Boost" }
};

const wheelRewards = [
  { label: "+50 Coins", type: "coins", value: 50 },
  { label: "+100 Coins", type: "coins", value: 100 },
  { label: "Double Win", type: "powerup", value: "doubleWin" },
  { label: "Jackpot Boost", type: "powerup", value: "jackpotBoost" },
  { label: "Lose", type: "lose", value: 0 }
];

let coins = loadNumber(storageKeys.coins, startingCoins);
let activePowerUp = loadText(storageKeys.activePowerUp, "none");
let lastRewardClaim = loadNumber(storageKeys.lastRewardClaim, 0);
let lastWheelSpin = loadNumber(storageKeys.lastWheelSpin, 0);
let unlockedLevels = normalizeUnlockedLevels(loadArray(storageKeys.unlockedLevels, [1]));
let currentLevelId = loadNumber(storageKeys.currentLevel, 1);
let upgrades = normalizeUpgrades(loadObject(storageKeys.upgrades, { house: 0, casino: 0, vault: 0 }));
let isSpinning = false;
let isWheelSpinning = false;
let audioContext;
let wheelRotation = 0;
let pendingUnlockLevelId = null;

const slotMachine = document.getElementById("slot-machine");
const reels = [document.getElementById("reel-0"), document.getElementById("reel-1"), document.getElementById("reel-2")];
const coinsDisplay = document.getElementById("coins");
const coinCapDisplay = document.getElementById("coin-cap");
const powerUpDisplay = document.getElementById("active-power-up");
const levelBonusDisplay = document.getElementById("level-bonus");
const currentLevelLabel = document.getElementById("current-level-label");
const themeNameDisplay = document.getElementById("theme-name");
const nextLevelLabel = document.getElementById("next-level-label");
const nextLevelHint = document.getElementById("next-level-hint");
const rewardNote = document.getElementById("reward-note");
const messageDisplay = document.getElementById("message");
const spinButton = document.getElementById("spin-button");
const shopButton = document.getElementById("shop-button");
const restartButton = document.getElementById("restart-button");
const dailyRewardButton = document.getElementById("daily-reward-button");
const dailyRewardStatus = document.getElementById("daily-reward-status");
const wheelButton = document.getElementById("wheel-button");
const wheelStatus = document.getElementById("wheel-status");
const wheelModal = document.getElementById("wheel-modal");
const shopModal = document.getElementById("shop-modal");
const unlockModal = document.getElementById("unlock-modal");
const spinWheelButton = document.getElementById("spin-wheel-button");
const wheel = document.getElementById("wheel");
const wheelResult = document.getElementById("wheel-result");
const mapRoad = document.getElementById("map-road");
const unlockCopy = document.getElementById("unlock-copy");
const unlockLevelName = document.getElementById("unlock-level-name");
const unlockLevelCost = document.getElementById("unlock-level-cost");
const confirmUnlockButton = document.getElementById("confirm-unlock-button");
const screenButtons = document.querySelectorAll(".tab-button");
const screens = document.querySelectorAll(".screen");
const houseLevelDisplay = document.getElementById("house-level");
const casinoLevelDisplay = document.getElementById("casino-level");
const vaultLevelDisplay = document.getElementById("vault-level");
const houseCostDisplay = document.getElementById("house-cost");
const casinoCostDisplay = document.getElementById("casino-cost");
const vaultCostDisplay = document.getElementById("vault-cost");
const houseButton = document.getElementById("upgrade-house-button");
const casinoButton = document.getElementById("upgrade-casino-button");
const vaultButton = document.getElementById("upgrade-vault-button");
const houseVisual = document.getElementById("house-visual");
const casinoVisual = document.getElementById("casino-visual");
const vaultVisual = document.getElementById("vault-visual");
const houseVisualLevel = document.getElementById("house-visual-level");
const casinoVisualLevel = document.getElementById("casino-visual-level");
const vaultVisualLevel = document.getElementById("vault-visual-level");
const houseEmoji = document.getElementById("house-emoji");
const casinoEmoji = document.getElementById("casino-emoji");
const vaultEmoji = document.getElementById("vault-emoji");

function loadNumber(key, fallback) {
  const savedValue = Number.parseInt(localStorage.getItem(key) || "", 10);
  return Number.isFinite(savedValue) ? savedValue : fallback;
}

function loadText(key, fallback) {
  const savedValue = localStorage.getItem(key);
  return savedValue || fallback;
}

function loadArray(key, fallback) {
  try {
    const savedValue = JSON.parse(localStorage.getItem(key) || "");
    return Array.isArray(savedValue) ? savedValue : fallback;
  } catch {
    return fallback;
  }
}

function loadObject(key, fallback) {
  try {
    const savedValue = JSON.parse(localStorage.getItem(key) || "");
    return savedValue && typeof savedValue === "object" ? savedValue : fallback;
  } catch {
    return fallback;
  }
}

function normalizeUnlockedLevels(levelIds) {
  const validIds = levelIds
    .map((levelId) => Number.parseInt(levelId, 10))
    .filter((levelId) => levels.some((level) => level.id === levelId));

  if (!validIds.includes(1)) {
    validIds.push(1);
  }

  return [...new Set(validIds)].sort((first, second) => first - second);
}

function clampUpgradeLevel(type, level) {
  const maxLevel = baseUpgradeConfigs[type].costs.length;
  return Math.max(0, Math.min(maxLevel, Number.parseInt(level || 0, 10)));
}

function normalizeUpgrades(value) {
  return {
    house: clampUpgradeLevel("house", value.house),
    casino: clampUpgradeLevel("casino", value.casino),
    vault: clampUpgradeLevel("vault", value.vault)
  };
}

function saveGame() {
  localStorage.setItem(storageKeys.coins, String(coins));
  localStorage.setItem(storageKeys.activePowerUp, activePowerUp);
  localStorage.setItem(storageKeys.lastRewardClaim, String(lastRewardClaim));
  localStorage.setItem(storageKeys.lastWheelSpin, String(lastWheelSpin));
  localStorage.setItem(storageKeys.unlockedLevels, JSON.stringify(unlockedLevels));
  localStorage.setItem(storageKeys.currentLevel, String(currentLevelId));
  localStorage.setItem(storageKeys.upgrades, JSON.stringify(upgrades));
}

function getCurrentLevel() {
  const safeLevelId = unlockedLevels.includes(currentLevelId) ? currentLevelId : 1;
  return levels.find((level) => level.id === safeLevelId) || levels[0];
}

function getNextLockedLevel() {
  return levels.find((level) => !unlockedLevels.includes(level.id)) || null;
}

function getMaxCoins() {
  return 5000 + (upgrades.vault * baseUpgradeConfigs.vault.capIncrease);
}

function getCasinoBonusMultiplier() {
  return 1 + (upgrades.casino * baseUpgradeConfigs.casino.bonusPerLevel);
}

function updateCoins() {
  coinsDisplay.textContent = coins;
  coinCapDisplay.textContent = `Vault cap: ${getMaxCoins()}`;
  coinsDisplay.parentElement.classList.remove("pulse");
  void coinsDisplay.parentElement.offsetWidth;
  coinsDisplay.parentElement.classList.add("pulse");
}

function updatePowerUpDisplay() {
  powerUpDisplay.textContent = powerUpDetails[activePowerUp]?.label || "None";
}

function showMessage(text, type = "") {
  messageDisplay.textContent = text;
  messageDisplay.className = `message ${type}`.trim();
}

function setCoins(newAmount) {
  coins = Math.max(0, Math.min(newAmount, getMaxCoins()));
  updateCoins();
  saveGame();
}

function changeCoins(amount) {
  setCoins(coins + amount);
}

function setActivePowerUp(value) {
  activePowerUp = powerUpDetails[value] ? value : "none";
  updatePowerUpDisplay();
  saveGame();
}

function setCurrentLevel(levelId) {
  if (!unlockedLevels.includes(levelId)) {
    return;
  }

  currentLevelId = levelId;
  applyCurrentTheme();
  renderMap();
  saveGame();
}

function canClaimReward() {
  return Date.now() - lastRewardClaim >= dayMs;
}

function canSpinWheel() {
  return Date.now() - lastWheelSpin >= dayMs;
}

function formatTimeLeft(timestamp) {
  const remaining = Math.max(0, dayMs - (Date.now() - timestamp));
  const hours = Math.floor(remaining / (60 * 60 * 1000));
  const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
  return `${hours}h ${minutes}m`;
}

function updateRewardButtons() {
  const rewardReady = canClaimReward();
  dailyRewardButton.disabled = !rewardReady;
  dailyRewardStatus.textContent = rewardReady ? "Ready to claim" : `Next reward in ${formatTimeLeft(lastRewardClaim)}`;

  const wheelReady = canSpinWheel();
  wheelButton.disabled = !wheelReady || isWheelSpinning;
  spinWheelButton.disabled = !wheelReady || isWheelSpinning;
  wheelStatus.textContent = wheelReady ? "1 free spin available" : `Next wheel in ${formatTimeLeft(lastWheelSpin)}`;
}

function setGameOverState() {
  const isGameOver = coins <= 0;
  restartButton.classList.toggle("hidden", !isGameOver);
  spinButton.disabled = isGameOver || isSpinning;

  if (isGameOver) {
    showMessage("Game over. You ran out of coins.", "warning");
  }
}

function getAudioContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) {
      return null;
    }
    audioContext = new AudioCtor();
  }
  return audioContext;
}

function playTone({ frequency, duration, type = "sine", volume = 0.03, delay = 0 }) {
  const context = getAudioContext();
  if (!context) {
    return;
  }

  const oscillator = context.createOscillator();
  const gainNode = context.createGain();
  const startAt = context.currentTime + delay;
  const endAt = startAt + duration;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  gainNode.gain.setValueAtTime(0.0001, startAt);
  gainNode.gain.exponentialRampToValueAtTime(volume, startAt + 0.01);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, endAt);

  oscillator.connect(gainNode);
  gainNode.connect(context.destination);
  oscillator.start(startAt);
  oscillator.stop(endAt);
}

function playSpinSound() {
  playTone({ frequency: 180, duration: 0.18, type: "sawtooth", volume: 0.025 });
  playTone({ frequency: 230, duration: 0.18, type: "sawtooth", volume: 0.02, delay: 0.08 });
  playTone({ frequency: 260, duration: 0.2, type: "triangle", volume: 0.018, delay: 0.16 });
}

function playWinSound() {
  playTone({ frequency: 523.25, duration: 0.12, type: "triangle", volume: 0.035 });
  playTone({ frequency: 659.25, duration: 0.12, type: "triangle", volume: 0.035, delay: 0.12 });
  playTone({ frequency: 783.99, duration: 0.18, type: "triangle", volume: 0.04, delay: 0.24 });
}

function playRewardSound() {
  playTone({ frequency: 440, duration: 0.1, type: "square", volume: 0.03 });
  playTone({ frequency: 587.33, duration: 0.16, type: "triangle", volume: 0.03, delay: 0.08 });
}

function getCurrentSymbols() {
  return getCurrentLevel().symbols;
}

function randomSymbol() {
  const currentSymbols = getCurrentSymbols();
  return currentSymbols[Math.floor(Math.random() * currentSymbols.length)];
}

function getWeightedResult() {
  if (activePowerUp === "luckySpin") {
    const boosted = randomSymbol();
    return Math.random() < 0.7 ? [boosted, boosted, randomSymbol()] : [boosted, boosted, boosted];
  }

  if (activePowerUp === "jackpotBoost" && Math.random() < 0.5) {
    const jackpotSymbol = randomSymbol();
    return [jackpotSymbol, jackpotSymbol, jackpotSymbol];
  }

  return [randomSymbol(), randomSymbol(), randomSymbol()];
}

function classifyWin(reward) {
  if (reward >= 300) {
    return "Big win";
  }
  if (reward >= 100) {
    return "Medium win";
  }
  return "Small win";
}

function calculateReward(result, matchCount) {
  let baseReward = 0;

  if (matchCount === 3) {
    const rareSymbol = getCurrentSymbols()[getCurrentSymbols().length - 1];
    baseReward = result[0] === rareSymbol ? 150 : 80;
  } else if (matchCount === 2) {
    baseReward = 25;
  }

  if (baseReward === 0) {
    return 0;
  }

  return Math.floor(baseReward * getCurrentLevel().multiplier * getCasinoBonusMultiplier());
}

function evaluateSpin(result) {
  const counts = {};
  result.forEach((symbol) => {
    counts[symbol] = (counts[symbol] || 0) + 1;
  });

  const matchCount = Math.max(...Object.values(counts));
  let reward = calculateReward(result, matchCount);
  let messageType = "lose";
  let messageText = "No match this time. Try again.";

  if (reward > 0 && activePowerUp === "doubleWin") {
    reward *= 2;
    messageType = "win";
    messageText = `Power-up hit. Double Win turns your payout into ${reward} coins.`;
  }

  if (reward > 0 && !messageText.startsWith("Power-up")) {
    const winTier = classifyWin(reward);
    messageType = "win";
    messageText = matchCount === 3
      ? `${winTier}! ${result.join(" ")} pays ${reward} coins.`
      : `${winTier}! Two symbols matched. You win ${reward} coins.`;
  }

  if (reward > 0) {
    changeCoins(reward);
    playWinSound();
    messageType = "win";
  }

  if (activePowerUp !== "none") {
    setActivePowerUp("none");
  }

  showMessage(messageText, messageType);
  updateLevelInfo();
}

function spinReel(reelElement, finalSymbol, stopDelay) {
  return new Promise((resolve) => {
    reelElement.classList.remove("stopped");
    reelElement.classList.add("spinning");

    const intervalId = window.setInterval(() => {
      reelElement.textContent = randomSymbol();
    }, 90);

    window.setTimeout(() => {
      window.clearInterval(intervalId);
      reelElement.classList.remove("spinning");
      reelElement.textContent = finalSymbol;
      reelElement.classList.add("stopped");
      resolve();
    }, stopDelay);
  });
}

async function handleSpin() {
  if (isSpinning) {
    return;
  }

  if (coins < spinCost) {
    showMessage("Not enough coins to spin.", "warning");
    setGameOverState();
    return;
  }

  isSpinning = true;
  spinButton.disabled = true;
  restartButton.classList.add("hidden");
  changeCoins(-spinCost);
  showMessage("Spinning...", "info");
  playSpinSound();

  const result = getWeightedResult();

  await Promise.all([
    spinReel(reels[0], result[0], 1100),
    spinReel(reels[1], result[1], 1450),
    spinReel(reels[2], result[2], 1800)
  ]);

  evaluateSpin(result);
  isSpinning = false;
  if (coins > 0) {
    spinButton.disabled = false;
  }
  setGameOverState();
}

function refreshReelsForLevel() {
  const currentSymbols = getCurrentSymbols();
  reels.forEach((reel, index) => {
    reel.textContent = currentSymbols[index % currentSymbols.length];
    reel.classList.remove("spinning", "stopped");
  });
}

function restartGame() {
  setCoins(startingCoins);
  setActivePowerUp("none");
  isSpinning = false;
  showMessage("Fresh start. Tap spin to play.");
  spinButton.disabled = false;
  restartButton.classList.add("hidden");
  refreshReelsForLevel();
}

function claimDailyReward() {
  if (!canClaimReward()) {
    showMessage("Daily reward already claimed. Come back later.", "warning");
    return;
  }

  lastRewardClaim = Date.now();
  changeCoins(50);
  saveGame();
  updateRewardButtons();
  playRewardSound();
  showMessage("Daily reward claimed. You received 50 coins.", "win");
}

function openModal(modal) {
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal(modal) {
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
}

function handleShopPurchase(event) {
  const button = event.target.closest(".shop-item");
  if (!button) {
    return;
  }

  const type = button.dataset.shopType;
  const value = button.dataset.value;
  const cost = Number.parseInt(button.dataset.cost || "0", 10);

  if (coins < cost) {
    showMessage("Not enough coins for that shop item.", "warning");
    return;
  }

  if (cost > 0) {
    changeCoins(-cost);
  }

  if (type === "coins") {
    changeCoins(Number.parseInt(value, 10));
    showMessage(`Shop purchase complete. Added ${value} coins.`, "win");
  } else if (type === "powerup") {
    setActivePowerUp(value);
    showMessage(`${powerUpDetails[value].label} is now active for your next spin.`, "info");
  }

  playRewardSound();
  updateLevelInfo();
}

function applyWheelReward(reward) {
  if (reward.type === "coins") {
    changeCoins(reward.value);
    showMessage(`Bonus wheel reward: ${reward.label}.`, "win");
    wheelResult.textContent = `You won ${reward.label}.`;
    playRewardSound();
    return;
  }

  if (reward.type === "powerup") {
    setActivePowerUp(reward.value);
    showMessage(`Bonus wheel reward: ${powerUpDetails[reward.value].label}.`, "info");
    wheelResult.textContent = `You unlocked ${powerUpDetails[reward.value].label}.`;
    playRewardSound();
    return;
  }

  showMessage("Bonus wheel landed on Lose. Better luck next time.", "lose");
  wheelResult.textContent = "The wheel landed on Lose.";
}

function spinWheel() {
  if (isWheelSpinning || !canSpinWheel()) {
    return;
  }

  isWheelSpinning = true;
  lastWheelSpin = Date.now();
  saveGame();
  updateRewardButtons();
  wheelResult.textContent = "The wheel is spinning...";
  playSpinSound();

  const rewardIndex = Math.floor(Math.random() * wheelRewards.length);
  const sliceAngle = 360 / wheelRewards.length;
  const targetAngle = rewardIndex * sliceAngle + sliceAngle / 2;
  wheelRotation += (360 * 6) + (360 - targetAngle);
  wheel.style.transform = `rotate(${wheelRotation}deg)`;

  window.setTimeout(() => {
    applyWheelReward(wheelRewards[rewardIndex]);
    isWheelSpinning = false;
    updateRewardButtons();
    updateLevelInfo();
  }, 4400);
}

function updateLevelInfo() {
  const currentLevel = getCurrentLevel();
  const nextLevel = getNextLockedLevel();
  const casinoMultiplier = getCasinoBonusMultiplier();

  currentLevelLabel.textContent = `Level ${currentLevel.id}`;
  themeNameDisplay.textContent = currentLevel.name;
  levelBonusDisplay.textContent = `Level x${currentLevel.multiplier} | Casino x${casinoMultiplier.toFixed(2)}`;
  rewardNote.textContent = `${currentLevel.note}. Area rewards use x${currentLevel.multiplier}, then base bonuses apply.`;

  if (nextLevel) {
    nextLevelLabel.textContent = `Level ${nextLevel.id}`;
    nextLevelHint.textContent = `${nextLevel.name} unlocks for ${nextLevel.cost} coins`;
  } else {
    nextLevelLabel.textContent = "Max Level";
    nextLevelHint.textContent = "All areas unlocked";
  }
}

function applyCurrentTheme() {
  const currentLevel = getCurrentLevel();
  slotMachine.dataset.theme = `level-${currentLevel.id}`;
  updateLevelInfo();
  refreshReelsForLevel();
}

function renderMap() {
  mapRoad.innerHTML = "";

  levels.forEach((level) => {
    const isUnlocked = unlockedLevels.includes(level.id);
    const isCurrent = currentLevelId === level.id;
    const node = document.createElement("button");
    node.type = "button";
    node.className = `level-node ${isUnlocked ? "unlocked" : "locked"} ${isCurrent ? "current" : ""}`.trim();
    node.dataset.levelId = String(level.id);
    node.innerHTML = `
      <span class="node-lock">${isUnlocked ? "✨" : "🔒"}</span>
      <span class="node-number">${level.id}</span>
      <strong>${level.name}</strong>
      <small>x${level.multiplier} reward multiplier</small>
      <small class="node-action">${isUnlocked ? "Tap to travel here" : `Locked | ${level.cost} coins`}</small>
    `;
    mapRoad.appendChild(node);
  });
}

function openUnlockModal(levelId) {
  const level = levels.find((entry) => entry.id === levelId);
  if (!level) {
    return;
  }

  pendingUnlockLevelId = levelId;
  unlockLevelName.textContent = `Level ${level.id}: ${level.name}`;
  unlockLevelCost.textContent = `${level.cost} coins`;
  unlockCopy.textContent = `Unlock ${level.name} to activate a x${level.multiplier} reward multiplier and a new symbol set.`;
  openModal(unlockModal);
}

function unlockPendingLevel() {
  const level = levels.find((entry) => entry.id === pendingUnlockLevelId);
  if (!level) {
    return;
  }

  if (coins < level.cost) {
    showMessage("Not enough coins to unlock that area.", "warning");
    return;
  }

  changeCoins(-level.cost);
  unlockedLevels = normalizeUnlockedLevels([...unlockedLevels, level.id]);
  setCurrentLevel(level.id);
  renderMap();
  closeModal(unlockModal);
  playRewardSound();
  showMessage(`${level.name} unlocked. Rewards are now boosted to x${level.multiplier}.`, "win");

  const unlockedNode = mapRoad.querySelector(`[data-level-id="${level.id}"]`);
  if (unlockedNode) {
    unlockedNode.classList.add("unlock-flash");
  }
}

function switchScreen(screenId) {
  screens.forEach((screen) => {
    screen.classList.toggle("active", screen.id === screenId);
  });

  screenButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.screen === screenId);
  });
}

function handleMapClick(event) {
  const node = event.target.closest(".level-node");
  if (!node) {
    return;
  }

  const levelId = Number.parseInt(node.dataset.levelId || "", 10);
  if (unlockedLevels.includes(levelId)) {
    setCurrentLevel(levelId);
    showMessage(`Travelled to ${getCurrentLevel().name}.`, "info");
  } else {
    openUnlockModal(levelId);
  }
}

function getUpgradeCost(type) {
  return baseUpgradeConfigs[type].costs[upgrades[type]] || null;
}

function renderBase() {
  houseLevelDisplay.textContent = `Level ${upgrades.house}`;
  casinoLevelDisplay.textContent = `Level ${upgrades.casino}`;
  vaultLevelDisplay.textContent = `Level ${upgrades.vault}`;

  const houseCost = getUpgradeCost("house");
  const casinoCost = getUpgradeCost("casino");
  const vaultCost = getUpgradeCost("vault");

  houseCostDisplay.textContent = houseCost ? `Cost: ${houseCost}` : "Maxed out";
  casinoCostDisplay.textContent = casinoCost ? `Cost: ${casinoCost}` : `Maxed out | +${Math.round((getCasinoBonusMultiplier() - 1) * 100)}% earnings`;
  vaultCostDisplay.textContent = vaultCost ? `Cost: ${vaultCost}` : `Maxed out | cap ${getMaxCoins()}`;

  houseButton.disabled = !houseCost;
  casinoButton.disabled = !casinoCost;
  vaultButton.disabled = !vaultCost;

  const houseName = baseUpgradeConfigs.house.visualNames[Math.max(0, upgrades.house - 1)] || "House";
  const houseVisualLevelValue = Math.min(Math.max(upgrades.house, 1), 3);
  const casinoVisualLevelValue = Math.min(Math.max(upgrades.casino, 1), 3);
  const vaultVisualLevelValue = Math.min(Math.max(upgrades.vault, 1), 3);

  houseVisual.className = `island-item house-item level-${houseVisualLevelValue}`;
  casinoVisual.className = `island-item casino-item level-${casinoVisualLevelValue}`;
  vaultVisual.className = `island-item vault-item level-${vaultVisualLevelValue}`;

  houseEmoji.textContent = upgrades.house >= 3 ? "🏡" : upgrades.house >= 2 ? "🏘️" : "🏠";
  casinoEmoji.textContent = upgrades.casino >= 2 ? "🎲" : "🎰";
  vaultEmoji.textContent = upgrades.vault >= 3 ? "🏦" : upgrades.vault >= 2 ? "💎" : "💰";

  houseVisual.querySelector(".building-name").textContent = houseName;
  casinoVisual.querySelector(".building-name").textContent = upgrades.casino === 0 ? "Casino" : "Casino Plus";
  vaultVisual.querySelector(".building-name").textContent = upgrades.vault === 0 ? "Vault" : "Mega Vault";

  houseVisualLevel.textContent = `Lv.${upgrades.house}`;
  casinoVisualLevel.textContent = `Lv.${upgrades.casino}`;
  vaultVisualLevel.textContent = `Lv.${upgrades.vault}`;
  updateCoins();
}

function upgradeBase(type) {
  const cost = getUpgradeCost(type);
  if (!cost) {
    showMessage(`${baseUpgradeConfigs[type].label} is already maxed out.`, "info");
    return;
  }

  if (coins < cost) {
    showMessage("Not enough coins for that base upgrade.", "warning");
    return;
  }

  changeCoins(-cost);
  upgrades[type] += 1;
  saveGame();
  renderBase();
  updateLevelInfo();
  playRewardSound();
  showMessage(`${baseUpgradeConfigs[type].label} upgraded to level ${upgrades[type]}.`, "win");

  const building = type === "house" ? houseVisual : type === "casino" ? casinoVisual : vaultVisual;
  building.classList.remove("building-flash");
  void building.offsetWidth;
  building.classList.add("building-flash");
}

function handleModalClose(event) {
  const modalId = event.target.dataset.closeModal;
  if (!modalId) {
    return;
  }

  closeModal(document.getElementById(modalId));
}

function setupEventListeners() {
  spinButton.addEventListener("click", handleSpin);
  restartButton.addEventListener("click", restartGame);
  dailyRewardButton.addEventListener("click", claimDailyReward);
  shopButton.addEventListener("click", () => openModal(shopModal));
  wheelButton.addEventListener("click", () => openModal(wheelModal));
  spinWheelButton.addEventListener("click", spinWheel);
  confirmUnlockButton.addEventListener("click", unlockPendingLevel);
  mapRoad.addEventListener("click", handleMapClick);
  houseButton.addEventListener("click", () => upgradeBase("house"));
  casinoButton.addEventListener("click", () => upgradeBase("casino"));
  vaultButton.addEventListener("click", () => upgradeBase("vault"));
  houseVisual.addEventListener("click", () => upgradeBase("house"));
  casinoVisual.addEventListener("click", () => upgradeBase("casino"));
  vaultVisual.addEventListener("click", () => upgradeBase("vault"));

  screenButtons.forEach((button) => {
    button.addEventListener("click", () => switchScreen(button.dataset.screen));
  });

  shopModal.addEventListener("click", handleModalClose);
  wheelModal.addEventListener("click", handleModalClose);
  unlockModal.addEventListener("click", handleModalClose);
  shopModal.querySelector(".modal-panel").addEventListener("click", handleShopPurchase);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeModal(shopModal);
      closeModal(wheelModal);
      closeModal(unlockModal);
    }
  });
}

function initialize() {
  currentLevelId = unlockedLevels.includes(currentLevelId) ? currentLevelId : 1;
  setCoins(coins);
  updatePowerUpDisplay();
  updateRewardButtons();
  renderMap();
  renderBase();
  applyCurrentTheme();
  setGameOverState();
  switchScreen("play-screen");
  setupEventListeners();
}

initialize();
window.setInterval(updateRewardButtons, 60000);
