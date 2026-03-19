/* ================================================================
   1. Configuration — the items list (edit this to customize)
   2. State — variables that track what's happening right now
   3. Utilities — helper functions
   4. Tracker Tab — the "Today" counting interface
   5. History Tab — browsing and editing past records
   6. Tab Switching — toggling between tabs
   7. Initialization — runs when the page first loads
================================================================ */


/* ================================================================
   1. CONFIGURATION
================================================================ */
const ITEMS = [
  "Outgoing",
  "Scans",
  "Packages",
  "Raw Letters",
  "Raw Flats",
  "Tub Flats",
  "Accountables",
  "Unscan (Box)",
  "Unscan (Door)",
  "Trip to Door",
  "Door Misc",
  "Carrier Pickup Events",
  "Carrier Pickup Items",
  "Flats WSS",
  "Letters WSS",
  "Flats Box Holder",
  "Letter Box Holder",
  "Postage Due",
  "Stamp Stock",
];

/* ================================================================
   2. STATE
================================================================ */
let todayCounts = ITEMS.map(() => 0);
let historyDate = todayString();
let isEditMode = false;
let historyCounts = ITEMS.map(() => 0);

/* ================================================================
   3. UTILITIES
================================================================ */
function todayString() {
  return new Date().toLocaleDateString('en-CA');
}

function formatDisplayDate(dateStr) {
  const date = new Date(dateStr + "T12:00:00");
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month:   "short",
    day:     "numeric",
    year:    "numeric",
  });
}

function offsetDate(dateStr, days) {
  const date = new Date(dateStr + "T12:00:00");
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString('en-CA');
}

function showStatus(elementId, message) {
  const el = document.getElementById(elementId);
  el.textContent = message;
  el.classList.add("visible");

  setTimeout(() => {
    el.classList.remove("visible");
  }, 2500);
}


/* ================================================================
   4. TRACKER TAB
================================================================ */
function renderTracker() {
  const list = document.getElementById("trackerList");
  list.innerHTML = "";

  document.getElementById("headerDate").textContent = formatDisplayDate(todayString());

  ITEMS.forEach((itemName, index) => {
    const card = document.createElement("div");
    card.className = "item-card";
    card.style.setProperty("--i", index);

    card.innerHTML = `
      <span class="item-label">${itemName}</span>
      <div class="item-controls">
        <!-- Minus button: decrements the count, min 0 -->
        <button class="btn-count btn-minus"
                onclick="adjustCount('tracker', ${index}, -1)"
                aria-label="Decrease ${itemName}">−</button>

        <!-- Number input: shows current count, can be typed into directly -->
        <input
          class="item-count-input"
          type="number"
          min="0"
          value="${todayCounts[index]}"
          inputmode="numeric"
          aria-label="${itemName} count"
          onchange="onInputChange('tracker', ${index}, this.value)"
        />

        <!-- Plus button: increments the count -->
        <button class="btn-count btn-plus"
                onclick="adjustCount('tracker', ${index}, 1)"
                aria-label="Increase ${itemName}">+</button>
      </div>
    `;

    list.appendChild(card);
  });
}

function adjustCount(tab, index, delta) {
  const counts = tab === "tracker" ? todayCounts : historyCounts;
  counts[index] = Math.max(0, counts[index] + delta);

  const inputs = document.querySelectorAll(
    `#${tab === "tracker" ? "trackerList" : "historyList"} .item-count-input`
  );
  if (inputs[index]) {
    inputs[index].value = counts[index];
  }

  if (tab === "history") autoSaveHistory();
}

function onInputChange(tab, index, value) {
  const counts = tab === "tracker" ? todayCounts : historyCounts;
  const parsed = parseInt(value, 10) || 0;
  counts[index] = Math.max(0, parsed);

  const inputs = document.querySelectorAll(
    `#${tab === "tracker" ? "trackerList" : "historyList"} .item-count-input`
  );
  if (inputs[index]) {
    inputs[index].value = counts[index];
  }

  if (tab === "history") autoSaveHistory();
}

async function saveToday() {
  try {
    syncInputsToState("tracker");

    await saveDay(todayString(), todayCounts);
    showStatus("saveStatus", "✓ Saved");
  } catch (err) {
    console.error("Save failed:", err);
    showStatus("saveStatus", "Save failed — try again");
  }
}

async function loadToday() {
  const counts = await loadDay(todayString());
  if (counts) {
    todayCounts = counts;
  } else {
    todayCounts = ITEMS.map(() => 0);
  }
}

function syncInputsToState(tab) {
  const listId = tab === "tracker" ? "trackerList" : "historyList";
  const counts = tab === "tracker" ? todayCounts : historyCounts;
  const inputs = document.querySelectorAll(`#${listId} .item-count-input`);

  inputs.forEach((input, index) => {
    counts[index] = Math.max(0, parseInt(input.value, 10) || 0);
  });
}

/* ================================================================
   5. HISTORY TAB
================================================================ */

/* ================================================================
   5. HISTORY TAB
   Browse and edit counts from previous days.
   
   Edit mode now persists across date changes and saves automatically
   on every +/− press or input change — no separate Save button needed.
================================================================ */

/*
  renderHistory()
  Builds the item cards in the History tab.
  Edit mode state (isEditMode) is preserved across date navigation —
  the list just re-renders with buttons shown or hidden accordingly.
*/
function renderHistory() {
  const list = document.getElementById("historyList");
  list.innerHTML = "";

  // Apply the correct class based on current edit mode state
  // (isEditMode persists — we no longer reset it on date change)
  list.className = isEditMode ? "item-list" : "item-list history-view";

  // Update the header date
  document.getElementById("headerDate").textContent = formatDisplayDate(historyDate);

  // Update the date shown between the arrows
  document.getElementById("historyDateDisplay").textContent = formatDisplayDate(historyDate);

  // Sync the hidden date picker's value (so it opens on the right date)
  document.getElementById("historyDatePicker").value = historyDate;

  ITEMS.forEach((itemName, index) => {
    const card = document.createElement("div");
    card.className = "item-card";
    card.style.setProperty("--i", index);

    card.innerHTML = `
      <span class="item-label">${itemName}</span>
      <div class="item-controls">
        <button class="btn-count btn-minus"
                onclick="adjustCount('history', ${index}, -1)"
                aria-label="Decrease ${itemName}">−</button>

        <input
          class="item-count-input"
          type="number"
          min="0"
          value="${historyCounts[index]}"
          inputmode="numeric"
          aria-label="${itemName} count"
          onchange="onInputChange('history', ${index}, this.value)"
        />

        <button class="btn-count btn-plus"
                onclick="adjustCount('history', ${index}, 1)"
                aria-label="Increase ${itemName}">+</button>
      </div>
    `;

    list.appendChild(card);
  });

  updateEditModeUI();
}


async function loadHistoryDate(dateStr) {
  historyDate = dateStr;

  const counts = await loadDay(dateStr);
  historyCounts = counts || ITEMS.map(() => 0);

  renderHistory();
}


async function changeHistoryDate(delta) {
  const newDate = offsetDate(historyDate, delta);
  await loadHistoryDate(newDate);
}

function openDatePicker() {
  document.getElementById("historyDatePicker").showPicker();
}


async function onDatePickerChange() {
  const picker = document.getElementById("historyDatePicker");
  if (picker.value) {
    await loadHistoryDate(picker.value);
  }
}


async function autoSaveHistory() {
  if (!isEditMode) return;
  try {
    await saveDay(historyDate, historyCounts);
  } catch (err) {
    console.error("Auto-save failed:", err);
  }
}

function toggleEditMode() {
  isEditMode = !isEditMode;
  updateEditModeUI();
}

function updateEditModeUI() {
  const list    = document.getElementById("historyList");
  const editBtn = document.getElementById("editBtn");

  if (isEditMode) {
    list.classList.remove("history-view");
    editBtn.textContent = "Done";
    editBtn.classList.add("is-editing");
    editBtn.classList.remove("is-saving");
  } else {
    list.classList.add("history-view");
    editBtn.textContent = "Edit";
    editBtn.classList.remove("is-editing");
    editBtn.classList.remove("is-saving");
  }
}

/* ================================================================
   6. TAB SWITCHING
================================================================ */
function switchTab(tabName) {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });

  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${tabName}`);
  });

  if (tabName === "tracker") {
    document.getElementById("headerDate").textContent = formatDisplayDate(todayString());
  } else if (tabName === "history") {
    document.getElementById("headerDate").textContent = formatDisplayDate(historyDate);
  } else if (tabName === "overview") {
    document.getElementById("headerDate").textContent = "Overview";
    renderOverview();
  }
}

/* ================================================================
   7. INITIALIZATION
================================================================ */
async function init() {
  try {
    await loadToday();

    renderTracker();

    await loadHistoryDate(todayString());

    console.log("Daily Tracker initialized successfully.");
  } catch (err) {
    console.error("Initialization failed:", err);
  }
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("sw.js")
      .then(() => console.log("Service worker registered."))
      .catch((err) => console.error("Service worker registration failed:", err));
  });
}

init();