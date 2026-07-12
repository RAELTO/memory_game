// ---------- Data ----------

const PAIRS = [
  { id: 1, sentence: "___ is my best friend.", pronoun: "He", type: "personal", explanation: "\"He\" replaces a male subject." },
  { id: 2, sentence: "___ is a good teacher.", pronoun: "She", type: "personal", explanation: "\"She\" replaces a female subject." },
  { id: 3, sentence: "___ live in Tuluá.", pronoun: "We", type: "personal", explanation: "\"We\" replaces the speaker + others (subject)." },
  { id: 4, sentence: "___ are doing homework together.", pronoun: "They", type: "personal", explanation: "\"They\" replaces a plural subject." },
  { id: 5, sentence: "This is ___ bag.", pronoun: "her", type: "possessive", explanation: "\"her\" shows possession before a noun." },
  { id: 6, sentence: "That book is ___.", pronoun: "mine", type: "possessive", explanation: "\"mine\" replaces \"my book\" entirely." },
  { id: 7, sentence: "The dog is ___.", pronoun: "ours", type: "possessive", explanation: "\"ours\" replaces \"our dog\" entirely." },
  { id: 8, sentence: "I like ___ a lot.", pronoun: "him", type: "object", explanation: "\"him\" receives the action of the verb \"like\"." },
  { id: 9, sentence: "My mom gave ___ a gift.", pronoun: "me", type: "object", explanation: "\"me\" receives the action (indirect object)." },
  { id: 10, sentence: "Can you help ___?", pronoun: "us", type: "object", explanation: "\"us\" receives the action of the verb \"help\"." },
  { id: 11, sentence: "The teacher gave the book to ___.", pronoun: "them", type: "object", explanation: "\"them\" receives the action of the verb \"gave\" (plural object)." },
];

const WILDCARDS = [
  { id: "w1", label: "Extra Turn", icon: "🌟", effect: "extra", text: "Flip again!" },
  { id: "w2", label: "Lose a Pair", icon: "⚠️", effect: "lose", text: "Return one of your pairs." },
];

// ---------- State ----------

let cards = [];
let flippedIndices = [];
let lockBoard = false;
let currentPlayer = 1;
let scores = { 1: 0, 2: 0 };
let matchedPairsCount = 0;

const boardEl = document.getElementById("game-board");
const statusEl = document.getElementById("status");
const score1El = document.getElementById("score1");
const score2El = document.getElementById("score2");
const player1El = document.getElementById("player1");
const player2El = document.getElementById("player2");
const restartBtn = document.getElementById("restart-btn");

// ---------- Build & shuffle ----------

function buildCards() {
  const deck = [];

  PAIRS.forEach((pair) => {
    deck.push({
      pairId: pair.id,
      role: "sentence",
      kind: "content",
      content: pair.sentence,
      type: pair.type,
      explanation: pair.explanation,
    });
    deck.push({
      pairId: pair.id,
      role: "pronoun",
      kind: "content",
      content: pair.pronoun,
      type: pair.type,
      explanation: pair.explanation,
    });
  });

  WILDCARDS.forEach((wc) => {
    deck.push({
      pairId: wc.id,
      role: "wildcard",
      kind: "wildcard",
      content: `${wc.icon} ${wc.label}`,
      type: `wildcard-${wc.effect}`,
      effect: wc.effect,
      explanation: wc.text,
    });
  });

  return deck;
}

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// ---------- Render ----------

function render() {
  boardEl.innerHTML = "";
  cards.forEach((card, index) => {
    const cardEl = document.createElement("div");
    cardEl.className = "card" + (card.role === "pronoun" ? " pronoun-card" : "");
    cardEl.dataset.index = index;

    cardEl.innerHTML = `
      <div class="card-inner">
        <div class="card-front">?</div>
        <div class="card-back type-${card.type}">
          <span class="content">${card.content}</span>
          <span class="type-tag">${card.kind === "wildcard" ? card.explanation : card.type}</span>
        </div>
      </div>
    `;

    cardEl.addEventListener("click", () => onCardClick(index));
    boardEl.appendChild(cardEl);
  });
}

function getCardEl(index) {
  return boardEl.querySelector(`.card[data-index="${index}"]`);
}

// ---------- Game logic ----------

function onCardClick(index) {
  if (lockBoard) return;
  const card = cards[index];
  if (card.matched || flippedIndices.includes(index)) return;
  if (flippedIndices.length >= 2) return;

  getCardEl(index).classList.add("flipped");
  flippedIndices.push(index);

  if (flippedIndices.length === 2) {
    lockBoard = true;
    setTimeout(resolveTurn, 600);
  }
}

function resolveTurn() {
  const [i1, i2] = flippedIndices;
  const c1 = cards[i1];
  const c2 = cards[i2];

  if (c1.kind === "wildcard" || c2.kind === "wildcard") {
    handleWildcard(c1.kind === "wildcard" ? c1 : c2, i1, i2);
  } else if (c1.pairId === c2.pairId) {
    handleMatch(i1, i2);
  } else {
    handleMismatch(i1, i2);
  }
}

function handleMatch(i1, i2) {
  cards[i1].matched = true;
  cards[i2].matched = true;
  getCardEl(i1).classList.add("matched");
  getCardEl(i2).classList.add("matched");

  scores[currentPlayer]++;
  matchedPairsCount++;
  updateScores();
  showStatus("✅ Match!", "match");

  flippedIndices = [];
  lockBoard = false;

  checkWin();
}

function handleMismatch(i1, i2) {
  showStatus("❌ Try again!", "mismatch");
  setTimeout(() => {
    getCardEl(i1).classList.remove("flipped");
    getCardEl(i2).classList.remove("flipped");
    flippedIndices = [];
    lockBoard = false;
    switchPlayer();
  }, 900);
}

function handleWildcard(wildcardCard, i1, i2) {
  if (wildcardCard.effect === "extra") {
    showStatus("🌟 Extra Turn! Flip again!", "wildcard");
    setTimeout(() => {
      getCardEl(i1).classList.remove("flipped");
      getCardEl(i2).classList.remove("flipped");
      flippedIndices = [];
      lockBoard = false;
    }, 900);
  } else {
    const returned = returnAPair(currentPlayer);
    const msg = returned
      ? "⚠️ Lose a Pair! One pair returned to the board."
      : "⚠️ Lose a Pair! (No pairs to return.)";
    showStatus(msg, "wildcard");
    setTimeout(() => {
      getCardEl(i1).classList.remove("flipped");
      getCardEl(i2).classList.remove("flipped");
      flippedIndices = [];
      lockBoard = false;
      switchPlayer();
    }, 900);
  }
}

function returnAPair(player) {
  if (scores[player] <= 0) return false;

  const matchedPairIds = new Set();
  cards.forEach((c) => {
    if (c.matched && c.kind === "content") matchedPairIds.add(c.pairId);
  });
  if (matchedPairIds.size === 0) return false;

  const pairIdToReturn = [...matchedPairIds][Math.floor(Math.random() * matchedPairIds.size)];

  cards.forEach((c, idx) => {
    if (c.kind === "content" && c.pairId === pairIdToReturn && c.matched) {
      c.matched = false;
      getCardEl(idx).classList.remove("matched", "flipped");
    }
  });

  scores[player]--;
  matchedPairsCount--;
  updateScores();
  return true;
}

function switchPlayer() {
  currentPlayer = currentPlayer === 1 ? 2 : 1;
  player1El.classList.toggle("active", currentPlayer === 1);
  player2El.classList.toggle("active", currentPlayer === 2);
}

function updateScores() {
  score1El.textContent = scores[1];
  score2El.textContent = scores[2];
}

function showStatus(message, className) {
  statusEl.textContent = message;
  statusEl.className = "status " + className;
}

function checkWin() {
  if (matchedPairsCount >= PAIRS.length) {
    lockBoard = true;
    let winnerMsg;
    if (scores[1] > scores[2]) winnerMsg = `🏆 Player 1 wins! (${scores[1]} - ${scores[2]})`;
    else if (scores[2] > scores[1]) winnerMsg = `🏆 Player 2 wins! (${scores[2]} - ${scores[1]})`;
    else winnerMsg = `🤝 It's a tie! (${scores[1]} - ${scores[2]})`;
    showStatus(`🎉 Game over! ${winnerMsg}`, "win");
  }
}

// ---------- Restart ----------

function startGame() {
  cards = shuffle(buildCards());
  flippedIndices = [];
  lockBoard = false;
  currentPlayer = 1;
  scores = { 1: 0, 2: 0 };
  matchedPairsCount = 0;

  updateScores();
  player1El.classList.add("active");
  player2El.classList.remove("active");
  showStatus("", "");
  render();
}

restartBtn.addEventListener("click", startGame);

startGame();
