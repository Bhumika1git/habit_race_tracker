// ── Colour & emoji pools ──────────────────────────────────────────────────────
const CAR_COLORS = [
  '#00ff88', '#ff2d78', '#00cfff', '#ffe600',
  '#bf5fff', '#ff8c00', '#00e5ff', '#ff4da6'
];
const CAR_EMOJIS = ['🏎️', '🚗', '🚕', '🚙', '🏍️', '🛻', '🚓', '🚑'];

// ── Load habits from localStorage ────────────────────────────────────────────
let habits = JSON.parse(localStorage.getItem('habitRace_habits') || '[]');

// ── Helpers ───────────────────────────────────────────────────────────────────
function save() {
  localStorage.setItem('habitRace_habits', JSON.stringify(habits));
}

function todayStr() {
  return new Date().toDateString();
}

// ── Daily reset: clear doneToday if a new day has started ────────────────────
habits.forEach(h => {
  if (h.lastChecked !== todayStr()) {
    h.doneToday = false;
  }
});
save();

// ── Show today's date in the banner ──────────────────────────────────────────
document.getElementById('todayBanner').textContent =
  '📅 ' + new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  });

// ── Add a new habit ───────────────────────────────────────────────────────────
function addHabit() {
  const input     = document.getElementById('habitInput');
  const goalInput = document.getElementById('goalInput');
  const name      = input.value.trim();

  if (!name) return; // do nothing if the name is empty

  // Default goal is 30 days if the user leaves the field blank
  const goal = Math.max(1, parseInt(goalInput.value) || 30);

  // Pick colour & emoji based on how many habits already exist
  const colorIdx = habits.length % CAR_COLORS.length;

  const habit = {
    id:          Date.now(),   // unique ID = timestamp
    name,
    goal,
    progress:    0,            // how many days checked in so far
    streak:      0,            // current consecutive-day streak
    doneToday:   false,        // has the user checked in today?
    lastChecked: '',           // date string of last check-in
    prevChecked: '',           // used to calculate streaks
    color:       CAR_COLORS[colorIdx],
    car:         CAR_EMOJIS[colorIdx],
    won:         false         // true once progress reaches goal
  };

  habits.push(habit);
  save();
  input.value     = '';
  goalInput.value = '';
  renderAll();
}

// ── Check in a habit for today ────────────────────────────────────────────────
function checkHabit(id) {
  const h = habits.find(x => x.id === id);
  if (!h || h.doneToday || h.won) return; // guard: already done or finished

  h.doneToday   = true;
  h.lastChecked = todayStr();
  h.progress    = Math.min(h.progress + 1, h.goal);

  // Streak: did the user also check in yesterday?
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  if (h.prevChecked === yesterday.toDateString()) {
    h.streak += 1;                // continued streak
  } else if (h.prevChecked !== todayStr()) {
    h.streak = 1;                 // streak broken — reset to 1
  }
  h.prevChecked = todayStr();

  // Check if the race is won
  if (h.progress >= h.goal) {
    h.won = true;
    spawnConfetti();
  }

  save();
  renderAll();
}

// ── Delete a habit ────────────────────────────────────────────────────────────
function deleteHabit(id) {
  habits = habits.filter(x => x.id !== id);
  save();
  renderAll();
}

// ── Confetti animation ────────────────────────────────────────────────────────
function spawnConfetti() {
  const wrap   = document.getElementById('confettiWrap');
  wrap.innerHTML = '';
  const colors = ['#00ff88', '#ff2d78', '#ffe600', '#00cfff', '#bf5fff'];

  for (let i = 0; i < 60; i++) {
    const div = document.createElement('div');
    div.className          = 'confetti-piece';
    div.style.left         = Math.random() * 100 + 'vw';
    div.style.background   = colors[Math.floor(Math.random() * colors.length)];
    div.style.width        = (8 + Math.random() * 8) + 'px';
    div.style.height       = (8 + Math.random() * 8) + 'px';
    div.style.animationDelay    = Math.random() * 0.8 + 's';
    div.style.animationDuration = (1.8 + Math.random() * 1) + 's';
    wrap.appendChild(div);
  }

  // Clean up confetti pieces after animation finishes
  setTimeout(() => wrap.innerHTML = '', 3500);
}

// ── Render all habit cards ────────────────────────────────────────────────────
function renderAll() {
  const container = document.getElementById('tracks');
  const empty     = document.getElementById('emptyState');

  // Show or hide the empty state message
  empty.style.display = habits.length === 0 ? 'block' : 'none';

  // Remove existing cards before redrawing
  document.querySelectorAll('.habit-card').forEach(el => el.remove());

  habits.forEach(h => {
    const pct     = h.progress / h.goal;          // 0.0 → 1.0
    const carLeft = 2 + pct * 78;                 // % position along the track
    const lineWidth = pct > 0.02 ? (carLeft - 2) + '%' : '0px';

    // Build the card element
    const card = document.createElement('div');
    card.className = 'habit-card';
    card.id        = 'card-' + h.id;
    card.style.setProperty('--car-color', h.color); // drives all neon colours on the card

    card.innerHTML = `
      <div class="card-top">
        <span class="habit-name">${h.car} ${h.name.toUpperCase()}</span>
        <div class="card-right">
          <span class="streak-badge">🔥 ${h.streak} day streak</span>
          <button class="btn-check"
            onclick="checkHabit(${h.id})"
            ${h.doneToday || h.won ? 'disabled' : ''}>
            ${h.doneToday ? '✓ DONE' : 'CHECK IN'}
          </button>
          <button class="btn-delete" onclick="deleteHabit(${h.id})" title="Remove">✕</button>
        </div>
      </div>

      <div class="track-road">
        <div class="speed-lines" style="
          left: 4%;
          width: ${lineWidth};
          opacity: ${pct > 0 ? 0.25 : 0};
        "></div>
        <div class="car" style="left: calc(${carLeft}% - 18px);">${h.car}</div>
        <div class="finish-line"></div>
        ${h.won ? '<div class="winner-overlay show">🏆 RACE COMPLETE!</div>' : ''}
      </div>

      <div class="progress-label">
        <span>START</span>
        <span>${h.progress} / ${h.goal} days → FINISH 🏁</span>
      </div>
    `;

    container.appendChild(card);
  });

  updateStats();
}

// ── Update the top stats bar ──────────────────────────────────────────────────
function updateStats() {
  document.getElementById('statTotal').textContent = habits.length;
  document.getElementById('statDone').textContent  = habits.filter(h => h.doneToday).length;
  document.getElementById('statWins').textContent  = habits.filter(h => h.won).length;
}

// ── Enter key triggers Add ────────────────────────────────────────────────────
document.getElementById('habitInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') addHabit();
});

// ── First render on page load ─────────────────────────────────────────────────
renderAll();