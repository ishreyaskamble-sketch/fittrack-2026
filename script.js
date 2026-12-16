/* =====================================================
   FITTRACK 2026 — V7
   Complete JavaScript foundation
   Developer: Shreyas Kamble
===================================================== */

"use strict";

const $ = (id) => document.getElementById(id);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const STORAGE_KEY = "fittrack_2026_v5_data";

const today = () => new Date().toISOString().slice(0, 10);

const makeId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const defaultData = {
  name: "",
  theme: "dark",
  activities: [],
  habits: [
    { id: makeId(), name: "Take a movement break", done: false },
    { id: makeId(), name: "Spend time outdoors", done: false },
    { id: makeId(), name: "Stretch comfortably", done: false }
  ],
  workouts: [],
  water: {},
  moods: [],
  sleep: [],
  plans: [],
  tasks: [],
  favorites: [],
  completedChallenges: [],
  settings: {}
};

let data = loadData();

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object") return defaultData;

    return {
      ...defaultData,
      ...saved,
      activities: Array.isArray(saved.activities) ? saved.activities : [],
      habits: Array.isArray(saved.habits) ? saved.habits : defaultData.habits,
      workouts: Array.isArray(saved.workouts) ? saved.workouts : [],
      moods: Array.isArray(saved.moods) ? saved.moods : [],
      sleep: Array.isArray(saved.sleep) ? saved.sleep : [],
      plans: Array.isArray(saved.plans) ? saved.plans : [],
      tasks: Array.isArray(saved.tasks) ? saved.tasks : [],
      favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
      completedChallenges: Array.isArray(saved.completedChallenges)
        ? saved.completedChallenges
        : []
    };
  } catch {
    return defaultData;
  }
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    toast("Could not save data. Check your browser storage.");
  }
}

function toast(message) {
  let element = $("appToast");

  if (!element) {
    element = document.createElement("div");
    element.id = "appToast";
    element.className = "toast";
    document.body.appendChild(element);
  }

  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 2600);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatDate(value) {
  if (!value) return "Today";

  return new Date(value + "T00:00:00").toLocaleDateString(
    undefined,
    { day: "numeric", month: "short", year: "numeric" }
  );
}

function getTodayActivities() {
  return data.activities.filter(item => item.date === today());
}

function getTodayWater() {
  return Number(data.water[today()] || 0);
}

/* =========================
   NAVIGATION
========================= */

const pageTitles = {
  dashboard: "Dashboard",
  activity: "Activity",
  exercises: "Exercise Library",
  workouts: "My Workouts",
  timer: "Focus Timer",
  challenges: "Challenges",
  wellness: "Wellness Journal",
  water: "Water Tracker",
  sleep: "Sleep Journal",
  habits: "Daily Habits",
  breathing: "Breathing",
  planner: "Planner",
  tasks: "Tasks",
  analytics: "Analytics",
  achievements: "Achievements",
  premium: "Premium",
  settings: "Settings"
};

function showPage(pageName) {
  const page = $(pageName);

  if (!page || !page.classList.contains("page")) return;

  $$(".page").forEach(item => item.classList.remove("active"));
  page.classList.add("active");

  $$(".nav-link").forEach(link => {
    link.classList.toggle(
      "active",
      link.dataset.page === pageName
    );
  });

  if ($("pageTitle")) {
    $("pageTitle").textContent = pageTitles[pageName] || "FitTrack";
  }

  $("mobileScrim")?.classList.remove("show");
  $(".sidebar")?.classList.remove("open");

  renderAll();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

$$(".nav-link").forEach(link => {
  link.addEventListener("click", () => {
    showPage(link.dataset.page);
  });
});

$("menuBtn")?.addEventListener("click", () => {
  $(".sidebar")?.classList.toggle("open");
  $("mobileScrim")?.classList.toggle("show");
});

$("mobileScrim")?.addEventListener("click", () => {
  $(".sidebar")?.classList.remove("open");
  $("mobileScrim")?.classList.remove("show");
});

/* =========================
   DATE AND CLOCK
========================= */

function updateClock() {
  const now = new Date();

  if ($("clockNow")) {
    $("clockNow").textContent = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  if ($("fullDate")) {
    $("fullDate").textContent = now.toLocaleDateString([], {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  if ($("todayLabel")) {
    $("todayLabel").textContent = formatDate(today());
  }
}

updateClock();
setInterval(updateClock, 1000);

/* =========================
   PROFILE AND THEME
========================= */

function renderProfile() {
  const name = data.name || "Your Name";

  if ($("sideName")) $("sideName").textContent = name;
  if ($("welcomeName")) $("welcomeName").textContent = name;
  if ($("displayName")) $("displayName").value = data.name || "";
}

function applyTheme() {
  document.documentElement.dataset.theme = data.theme;
  document.body.dataset.theme = data.theme;

  if ($("themeBtn")) {
    $("themeBtn").textContent =
      data.theme === "dark" ? "☀️" : "🌙";
  }

  if ($("settingsTheme")) {
    $("settingsTheme").value = data.theme;
  }
}

function toggleTheme() {
  data.theme = data.theme === "dark" ? "light" : "dark";
  saveData();
  applyTheme();
  toast("Theme updated");
}

$("themeBtn")?.addEventListener("click", toggleTheme);

$("settingsTheme")?.addEventListener("change", event => {
  data.theme = event.target.value;
  saveData();
  applyTheme();
});

$("saveName")?.addEventListener("click", () => {
  data.name = $("displayName")?.value.trim() || "";
  saveData();
  renderProfile();
  toast("Profile saved");
});

$("profileButtonTop")?.addEventListener("click", () => {
  showPage("settings");
});

/* =========================
   ACTIVITY TRACKER
========================= */

function renderActivity() {
  const list = $("activityHistory");
  if (!list) return;

  const items = [...data.activities].sort((a, b) =>
    (b.date || "").localeCompare(a.date || "")
  );

  if ($("activityCount")) {
    $("activityCount").textContent = data.activities.length;
  }

  if ($("activityMinutes")) {
    $("activityMinutes").textContent =
      data.activities.reduce((sum, item) => sum + Number(item.duration || 0), 0);
  }

  if ($("activityTypes")) {
    $("activityTypes").textContent =
      new Set(data.activities.map(item => item.type)).size;
  }

  list.innerHTML = items.length
    ? items.map(item => `
      <div class="list-item">
        <div>
          <strong>${escapeHTML(item.name)}</strong>
          <small>${escapeHTML(item.type)} · ${formatDate(item.date)}</small>
        </div>
        <span>${Number(item.duration)} min</span>
        <button class="icon-btn" data-delete-activity="${item.id}" aria-label="Delete activity">✕</button>
      </div>
    `).join("")
    : `<p class="empty-state">No activities recorded yet.</p>`;
}

$("activityForm")?.addEventListener("submit", event => {
  event.preventDefault();

  const name = $("activityName")?.value.trim();
  const duration = Number($("activityDuration")?.value);
  const type = $("activityType")?.value || "Other";
  const date = $("activityDate")?.value || today();

  if (!name || !Number.isFinite(duration) || duration <= 0) {
    toast("Enter an activity and a valid duration");
    return;
  }

  data.activities.push({
    id: makeId(),
    name,
    type,
    duration,
    date
  });

  saveData();
  event.target.reset();
  if ($("activityDate")) $("activityDate").value = today();

  renderAll();
  toast("Activity added");
});

$("activityHistory")?.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-activity]");
  if (!button) return;

  data.activities = data.activities.filter(
    item => item.id !== button.dataset.deleteActivity
  );

  saveData();
  renderAll();
  toast("Activity deleted");
});

/* =========================
   EXERCISE LIBRARY
========================= */

const exercises = [
  { name: "Walking", type: "Cardio", level: "Easy", info: "A simple way to enjoy movement." },
  { name: "Cycling", type: "Cardio", level: "Easy", info: "Ride at a comfortable pace." },
  { name: "Swimming", type: "Cardio", level: "Medium", info: "Choose a safe supervised pool." },
  { name: "Gentle Stretching", type: "Flexibility", level: "Easy", info: "Move gently without forcing a stretch." },
  { name: "Yoga Basics", type: "Flexibility", level: "Easy", info: "Try comfortable beginner poses." },
  { name: "Dance", type: "Cardio", level: "Easy", info: "Enjoy moving to music." },
  { name: "Bodyweight Squat", type: "Strength", level: "Medium", info: "Use a comfortable range of motion." },
  { name: "Wall Push-up", type: "Strength", level: "Easy", info: "A beginner-friendly push movement." },
  { name: "Bird Dog", type: "Strength", level: "Easy", info: "Focus on balance and control." },
  { name: "Calf Stretch", type: "Flexibility", level: "Easy", info: "Keep the movement gentle." },
  { name: "Brisk Walking", type: "Cardio", level: "Medium", info: "Walk at a pace that feels comfortable." },
  { name: "Balance Practice", type: "Balance", level: "Easy", info: "Practise near a stable support." }
];

function renderExercises() {
  const grid = $("exerciseGrid");
  if (!grid) return;

  const search = ($("exerciseSearch")?.value || "").toLowerCase();
  const filter = $("exerciseFilter")?.value || "All";

  const filtered = exercises.filter(item => {
    const matchesSearch =
      item.name.toLowerCase().includes(search) ||
      item.type.toLowerCase().includes(search);

    const matchesFilter =
      filter === "All" || item.type === filter;

    return matchesSearch && matchesFilter;
  });

  grid.innerHTML = filtered.length
    ? filtered.map(item => {
      const favorite = data.favorites.includes(item.name);

      return `
        <article class="exercise-card">
          <div class="exercise-card-top">
            <span class="exercise-icon">✦</span>
            <button class="icon-btn" data-favorite="${escapeHTML(item.name)}">
              ${favorite ? "★" : "☆"}
            </button>
          </div>
          <h3>${escapeHTML(item.name)}</h3>
          <p>${escapeHTML(item.info)}</p>
          <div class="exercise-meta">
            <span>${escapeHTML(item.type)}</span>
            <span>${escapeHTML(item.level)}</span>
          </div>
        </article>
      `;
    }).join("")
    : `<p class="empty-state">No matching exercises found.</p>`;
}

$("exerciseSearch")?.addEventListener("input", renderExercises);
$("exerciseFilter")?.addEventListener("change", renderExercises);

$("exerciseGrid")?.addEventListener("click", event => {
  const button = event.target.closest("[data-favorite]");
  if (!button) return;

  const name = button.dataset.favorite;

  if (data.favorites.includes(name)) {
    data.favorites = data.favorites.filter(item => item !== name);
  } else {
    data.favorites.push(name);
  }

  saveData();
  renderExercises();
});

/* =========================
   WORKOUT BUILDER
========================= */

function renderWorkouts() {
  const list = $("workoutList");
  if (!list) return;

  if ($("workoutTotal")) {
    $("workoutTotal").textContent = data.workouts.length;
  }

  list.innerHTML = data.workouts.length
    ? data.workouts.map(item => `
      <div class="list-item">
        <div>
          <strong>${escapeHTML(item.name)}</strong>
          <small>${formatDate(item.date)}</small>
        </div>
        <span>${item.duration} min</span>
        <button class="icon-btn" data-delete-workout="${item.id}">✕</button>
      </div>
    `).join("")
    : `<p class="empty-state">Your saved workouts will appear here.</p>`;
}

$("workoutForm")?.addEventListener("submit", event => {
  event.preventDefault();

  const name = $("workoutName")?.value.trim();
  const duration = Number($("workoutDuration")?.value);

  if (!name || !Number.isFinite(duration) || duration <= 0) {
    toast("Enter a workout and valid duration");
    return;
  }

  data.workouts.push({
    id: makeId(),
    name,
    duration,
    date: today()
  });

  saveData();
  event.target.reset();
  renderAll();
  toast("Workout saved");
});

$("workoutList")?.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-workout]");
  if (!button) return;

  data.workouts = data.workouts.filter(
    item => item.id !== button.dataset.deleteWorkout
  );

  saveData();
  renderAll();
});

$("clearWorkout")?.addEventListener("click", () => {
  if (!data.workouts.length) return;
  if (!confirm("Delete all saved workouts?")) return;

  data.workouts = [];
  saveData();
  renderAll();
  toast("Workouts cleared");
});

/* =========================
   FOCUS TIMER
========================= */

let timerSeconds = 25 * 60;
let timerInterval = null;
let timerRunning = false;

function renderTimer() {
  const minutes = Math.floor(timerSeconds / 60);
  const seconds = timerSeconds % 60;

  if ($("timerDisplay")) {
    $("timerDisplay").textContent =
      `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
}

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  timerRunning = false;
}

function startTimer() {
  if (timerRunning) return;

  if (timerSeconds <= 0) timerSeconds = 25 * 60;

  timerRunning = true;

  timerInterval = setInterval(() => {
    timerSeconds--;
    renderTimer();

    if (timerSeconds <= 0) {
      stopTimer();
      toast("Timer complete!");
    }
  }, 1000);
}

$("timerStart")?.addEventListener("click", startTimer);

$("timerPause")?.addEventListener("click", () => {
  stopTimer();
  toast("Timer paused");
});

$("timerReset")?.addEventListener("click", () => {
  stopTimer();
  timerSeconds = 25 * 60;
  renderTimer();
});

$$("[data-minutes]").forEach(button => {
  button.addEventListener("click", () => {
    stopTimer();

    const minutes = Number(button.dataset.minutes);
    if (!Number.isFinite(minutes) || minutes <= 0) return;

    timerSeconds = minutes * 60;
    renderTimer();
  });
});

renderTimer();

/* =========================
   CHALLENGES
========================= */

const challenges = [
  { id: "walk", title: "Movement Break", description: "Take a short movement break today.", reward: "Movement badge" },
  { id: "water", title: "Water Reminder", description: "Remember to drink water throughout the day.", reward: "Hydration badge" },
  { id: "stretch", title: "Gentle Stretch", description: "Try a comfortable stretch break.", reward: "Flexibility badge" },
  { id: "outdoors", title: "Outdoor Time", description: "Spend some time outdoors if possible.", reward: "Outdoor badge" },
  { id: "journal", title: "Journal Entry", description: "Write a short wellness journal entry.", reward: "Reflection badge" },
  { id: "plan", title: "Plan Your Day", description: "Add one useful item to your planner.", reward: "Planner badge" }
];

function renderChallenges() {
  const grid = $("challengeGrid");
  if (!grid) return;

  grid.innerHTML = challenges.map(item => {
    const done = data.completedChallenges.includes(item.id);

    return `
      <article class="challenge-card">
        <span>${done ? "✓" : "✦"}</span>
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.description)}</p>
        <small>${escapeHTML(item.reward)}</small>
        <button data-challenge="${item.id}" ${done ? "disabled" : ""}>
          ${done ? "Completed" : "Mark complete"}
        </button>
      </article>
    `;
  }).join("");
}

$("challengeGrid")?.addEventListener("click", event => {
  const button = event.target.closest("[data-challenge]");
  if (!button) return;

  const id = button.dataset.challenge;

  if (!data.completedChallenges.includes(id)) {
    data.completedChallenges.push(id);
    saveData();
    renderAll();
    toast("Challenge completed");
  }
});

/* =========================
   MOOD JOURNAL
========================= */

function renderMoods() {
  const list = $("moodHistory");
  if (!list) return;

  list.innerHTML = data.moods.length
    ? [...data.moods].reverse().map(item => `
      <div class="list-item">
        <div>
          <strong>${escapeHTML(item.mood)}</strong>
          <small>${formatDate(item.date)}</small>
          <p>${escapeHTML(item.note || "")}</p>
        </div>
        <button class="icon-btn" data-delete-mood="${item.id}">✕</button>
      </div>
    `).join("")
    : `<p class="empty-state">Your journal entries will appear here.</p>`;
}

$("moodForm")?.addEventListener("submit", event => {
  event.preventDefault();

  const mood = $("moodSelect")?.value;
  const note = $("moodNote")?.value.trim();

  if (!mood) {
    toast("Choose a mood first");
    return;
  }

  data.moods.push({
    id: makeId(),
    mood,
    note,
    date: today()
  });

  saveData();
  event.target.reset();
  renderAll();
  toast("Journal entry saved");
});

$("moodHistory")?.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-mood]");
  if (!button) return;

  data.moods = data.moods.filter(
    item => item.id !== button.dataset.deleteMood
  );

  saveData();
  renderAll();
});

/* =========================
   WATER TRACKER
========================= */

function renderWater() {
  const total = getTodayWater();

  if ($("waterTotal")) {
    $("waterTotal").textContent = `${total} ml`;
  }
}

$$("[data-water]").forEach(button => {
  button.addEventListener("click", () => {
    const amount = Number(button.dataset.water);

    if (!Number.isFinite(amount) || amount <= 0) return;

    data.water[today()] = getTodayWater() + amount;
    saveData();
    renderAll();
    toast(`${amount} ml added`);
  });
});

$("waterUndo")?.addEventListener("click", () => {
  data.water[today()] = Math.max(0, getTodayWater() - 250);
  saveData();
  renderAll();
  toast("Removed 250 ml");
});

/* =========================
   SLEEP JOURNAL
========================= */

function renderSleep() {
  const list = $("sleepHistory");
  if (!list) return;

  list.innerHTML = data.sleep.length
    ? [...data.sleep].reverse().map(item => `
      <div class="list-item">
        <div>
          <strong>${Number(item.hours)} hours</strong>
          <small>${formatDate(item.date)} · ${escapeHTML(item.feeling)}</small>
          <p>${escapeHTML(item.note || "")}</p>
        </div>
        <button class="icon-btn" data-delete-sleep="${item.id}">✕</button>
      </div>
    `).join("")
    : `<p class="empty-state">No sleep entries recorded yet.</p>`;
}

$("sleepForm")?.addEventListener("submit", event => {
  event.preventDefault();

  const hours = Number($("sleepHours")?.value);
  const feeling = $("sleepFeeling")?.value || "Not specified";
  const note = $("sleepNote")?.value.trim();

  if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
    toast("Enter a valid number of hours");
    return;
  }

  data.sleep.push({
    id: makeId(),
    hours,
    feeling,
    note,
    date: today()
  });

  saveData();
  event.target.reset();
  renderAll();
  toast("Sleep entry saved");
});

$("sleepHistory")?.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-sleep]");
  if (!button) return;

  data.sleep = data.sleep.filter(
    item => item.id !== button.dataset.deleteSleep
  );

  saveData();
  renderAll();
});

/* =========================
   HABIT TRACKER
========================= */

function renderHabits() {
  const list = $("habitList");
  if (!list) return;

  const completed = data.habits.filter(item => item.done).length;

  if ($("habitCount")) {
    $("habitCount").textContent = `${completed}/${data.habits.length}`;
  }

  if ($("habitBar")) {
    $("habitBar").style.width = data.habits.length
      ? `${completed / data.habits.length * 100}%`
      : "0%";
  }

  if ($("habitSummary")) {
    $("habitSummary").textContent = `${completed} of ${data.habits.length} completed`;
  }

  if ($("habitMessage")) {
    $("habitMessage").textContent =
      completed === data.habits.length && completed > 0
        ? "All habits completed. Great work!"
        : "Small, consistent steps matter.";
  }

  list.innerHTML = data.habits.length
    ? data.habits.map(item => `
      <div class="habit-item">
        <label>
          <input type="checkbox" data-habit="${item.id}" ${item.done ? "checked" : ""}>
          <span>${escapeHTML(item.name)}</span>
        </label>
        <button class="icon-btn" data-delete-habit="${item.id}">✕</button>
      </div>
    `).join("")
    : `<p class="empty-state">Add your first habit.</p>`;
}

$("habitForm")?.addEventListener("submit", event => {
  event.preventDefault();

  const name = $("habitInput")?.value.trim();
  if (!name) return;

  data.habits.push({
    id: makeId(),
    name,
    done: false
  });

  saveData();
  event.target.reset();
  renderAll();
  toast("Habit added");
});

$("habitList")?.addEventListener("change", event => {
  const checkbox = event.target.closest("[data-habit]");
  if (!checkbox) return;

  const habit = data.habits.find(
    item => item.id === checkbox.dataset.habit
  );

  if (habit) {
    habit.done = checkbox.checked;
    saveData();
    renderAll();
  }
});

$("habitList")?.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-habit]");
  if (!button) return;

  data.habits = data.habits.filter(
    item => item.id !== button.dataset.deleteHabit
  );

  saveData();
  renderAll();
});

/* =========================
   BREATHING GUIDE
========================= */

let breathingInterval = null;
let breathingStep = 0;

const breathingStages = [
  { text: "Breathe in", hint: "Gently breathe in", duration: 4 },
  { text: "Breathe out", hint: "Gently breathe out", duration: 4 }
];

function breathingTick() {
  const stage = breathingStages[breathingStep];

  if ($("breathText")) $("breathText").textContent = stage.text;
  if ($("breathHint")) $("breathHint").textContent = stage.hint;

  $("breathOrb")?.classList.toggle(
    "breathing-in",
    breathingStep === 0
  );

  breathingStep = (breathingStep + 1) % breathingStages.length;
}

$("breathStart")?.addEventListener("click", () => {
  if (breathingInterval) return;

  breathingStep = 0;
  breathingTick();
  breathingInterval = setInterval(breathingTick, 4000);
});

$("breathStop")?.addEventListener("click", () => {
  clearInterval(breathingInterval);
  breathingInterval = null;

  if ($("breathText")) $("breathText").textContent = "Ready";
  if ($("breathHint")) $("breathHint").textContent = "Start when comfortable";
  $("breathOrb")?.classList.remove("breathing-in");
});

/* =========================
   PLANNER
========================= */

function renderPlanner() {
  const grid = $("plannerGrid");
  if (!grid) return;

  const plans = [...data.plans].sort((a, b) =>
    `${a.day}${a.time}`.localeCompare(`${b.day}${b.time}`)
  );

  grid.innerHTML = plans.length
    ? plans.map(item => `
      <div class="list-item">
        <div>
          <strong>${escapeHTML(item.title)}</strong>
          <small>${formatDate(item.day)} · ${escapeHTML(item.time || "Any time")}</small>
        </div>
        <button class="icon-btn" data-delete-plan="${item.id}">✕</button>
      </div>
    `).join("")
    : `<p class="empty-state">Your plans will appear here.</p>`;
}

$("planForm")?.addEventListener("submit", event => {
  event.preventDefault();

  const title = $("planTitle")?.value.trim();
  const day = $("planDay")?.value || today();
  const time = $("planTime")?.value || "";

  if (!title) return;

  data.plans.push({
    id: makeId(),
    title,
    day,
    time
  });

  saveData();
  event.target.reset();
  renderAll();
  toast("Plan added");
});

$("plannerGrid")?.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-plan]");
  if (!button) return;

  data.plans = data.plans.filter(
    item => item.id !== button.dataset.deletePlan
  );

  saveData();
  renderAll();
});

/* =========================
   TASK MANAGER
========================= */

function renderTasks() {
  const list = $("taskList");
  if (!list) return;

  const completed = data.tasks.filter(item => item.done).length;

  if ($("taskCount")) {
    $("taskCount").textContent = `${completed}/${data.tasks.length} completed`;
  }

  list.innerHTML = data.tasks.length
    ? data.tasks.map(item => `
      <div class="task-item">
        <label>
          <input type="checkbox" data-task="${item.id}" ${item.done ? "checked" : ""}>
          <span>${escapeHTML(item.name)}</span>
        </label>
        <button class="icon-btn" data-delete-task="${item.id}">✕</button>
      </div>
    `).join("")
    : `<p class="empty-state">No tasks yet. Add one above.</p>`;
}

$("taskForm")?.addEventListener("submit", event => {
  event.preventDefault();

  const name = $("taskInput")?.value.trim();
  if (!name) return;

  data.tasks.push({
    id: makeId(),
    name,
    done: false
  });

  saveData();
  event.target.reset();
  renderAll();
  toast("Task added");
});

$("taskList")?.addEventListener("change", event => {
  const checkbox = event.target.closest("[data-task]");
  if (!checkbox) return;

  const task = data.tasks.find(
    item => item.id === checkbox.dataset.task
  );

  if (task) {
    task.done = checkbox.checked;
    saveData();
    renderAll();
  }
});

$("taskList")?.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-task]");
  if (!button) return;

  data.tasks = data.tasks.filter(
    item => item.id !== button.dataset.deleteTask
  );

  saveData();
  renderAll();
});

/* =========================
   ANALYTICS
========================= */

function renderAnalytics() {
  const totalSessions = data.activities.length;
  const totalMinutes = data.activities.reduce(
    (sum, item) => sum + Number(item.duration || 0), 0
  );

  const completedHabits = data.habits.filter(item => item.done).length;
  const average = totalSessions ? Math.round(totalMinutes / totalSessions) : 0;

  if ($("analyticsSessions")) $("analyticsSessions").textContent = totalSessions;
  if ($("analyticsMinutes")) $("analyticsMinutes").textContent = totalMinutes;
  if ($("analyticsAverage")) $("analyticsAverage").textContent = average;
  if ($("analyticsHabits")) $("analyticsHabits").textContent = completedHabits;

  const chart = $("analyticsChart");

  if (chart) {
    const days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = date.toISOString().slice(0, 10);

      const minutes = data.activities
        .filter(item => item.date === key)
        .reduce((sum, item) => sum + Number(item.duration || 0), 0);

      days.push({
        label: date.toLocaleDateString([], { weekday: "short" }),
        minutes
      });
    }

    const max = Math.max(30, ...days.map(item => item.minutes));

    chart.innerHTML = days.map(item => `
      <div class="chart-column">
        <div class="chart-bar"
          style="height:${Math.max(4, item.minutes / max * 100)}%"
          title="${item.minutes} minutes">
        </div>
        <small>${item.label}</small>
      </div>
    `).join("");
  }

  const breakdown = $("typeBreakdown");

  if (breakdown) {
    const counts = {};

    data.activities.forEach(item => {
      counts[item.type] = (counts[item.type] || 0) + 1;
    });

    breakdown.innerHTML = Object.keys(counts).length
      ? Object.entries(counts).map(([type, count]) => `
        <div class="list-item">
          <strong>${escapeHTML(type)}</strong>
          <span>${count} sessions</span>
        </div>
      `).join("")
      : `<p class="empty-state">Add activities to see your breakdown.</p>`;
  }
}

/* =========================
   DASHBOARD
========================= */

function renderDashboard() {
  const activities = getTodayActivities();
  const minutes = activities.reduce(
    (sum, item) => sum + Number(item.duration || 0), 0
  );

  if ($("statSessions")) $("statSessions").textContent = activities.length;
  if ($("statMinutes")) $("statMinutes").textContent = minutes;
  if ($("statHabits")) {
    $("statHabits").textContent =
      `${data.habits.filter(item => item.done).length}/${data.habits.length}`;
  }
  if ($("statWater")) $("statWater").textContent = `${getTodayWater()} ml`;

  const recent = $("recentActivity");

  if (recent) {
    const latest = [...data.activities].slice(-5).reverse();

    recent.innerHTML = latest.length
      ? latest.map(item => `
        <div class="list-item">
          <div>
            <strong>${escapeHTML(item.name)}</strong>
            <small>${escapeHTML(item.type)} · ${formatDate(item.date)}</small>
          </div>
          <span>${item.duration} min</span>
        </div>
      `).join("")
      : `<p class="empty-state">Your recent activities will appear here.</p>`;
  }

  const chart = $("weekChart");

  if (chart) {
    const days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = date.toISOString().slice(0, 10);

      const total = data.activities
        .filter(item => item.date === key)
        .reduce((sum, item) => sum + Number(item.duration || 0), 0);

      days.push({
        label: date.toLocaleDateString([], { weekday: "short" }),
        total
      });
    }

    const max = Math.max(30, ...days.map(item => item.total));

    chart.innerHTML = days.map(item => `
      <div class="chart-column">
        <div class="chart-bar"
          style="height:${Math.max(4, item.total / max * 100)}%"
          title="${item.total} minutes">
        </div>
        <small>${item.label}</small>
      </div>
    `).join("");
  }
}

/* =========================
   ACHIEVEMENTS
========================= */

function renderAchievements() {
  const container = $("achievements");
  if (!container) return;

  const achievements = [
    { title: "First Activity", unlocked: data.activities.length >= 1 },
    { title: "Five Activities", unlocked: data.activities.length >= 5 },
    { title: "Habit Starter", unlocked: data.habits.some(item => item.done) },
    { title: "Planner Starter", unlocked: data.plans.length >= 1 },
    { title: "Journal Starter", unlocked: data.moods.length >= 1 },
    { title: "Challenge Finisher", unlocked: data.completedChallenges.length >= 1 }
  ];

  container.innerHTML = achievements.map(item => `
    <div class="achievement-card ${item.unlocked ? "unlocked" : "locked"}">
      <span>${item.unlocked ? "🏆" : "🔒"}</span>
      <strong>${escapeHTML(item.title)}</strong>
      <small>${item.unlocked ? "Unlocked" : "Not unlocked yet"}</small>
    </div>
  `).join("");
}

/* =========================
   DATA EXPORT / IMPORT
========================= */

$("exportData")?.addEventListener("click", () => {
  const file = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(file);
  const link = document.createElement("a");

  link.href = url;
  link.download = "fittrack-backup.json";
  link.click();

  URL.revokeObjectURL(url);
  toast("Backup exported");
});

$("importData")?.addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const imported = JSON.parse(text);

    if (!imported || typeof imported !== "object") {
      throw new Error("Invalid backup");
    }

    const allowed = [
      "name", "theme", "activities", "habits", "workouts",
      "water", "moods", "sleep", "plans", "tasks",
      "favorites", "completedChallenges", "settings"
    ];

    allowed.forEach(key => {
      if (key in imported) data[key] = imported[key];
    });

    saveData();
    applyTheme();
    renderAll();
    toast("Backup imported");
  } catch {
    toast("That backup file could not be imported");
  }

  event.target.value = "";
});

$("resetData")?.addEventListener("click", () => {
  const confirmed = confirm(
    "This will permanently clear your FitTrack data in this browser. Continue?"
  );

  if (!confirmed) return;

  localStorage.removeItem(STORAGE_KEY);
  data = JSON.parse(JSON.stringify(defaultData));
  saveData();
  applyTheme();
  renderAll();
  toast("FitTrack data reset");
});

/* =========================
   PREMIUM DEMO
========================= */

$$("[data-premium]").forEach(button => {
  button.addEventListener("click", () => {
    toast("Premium is a preview. Payments are not enabled.");
  });
});

/* =========================
   RENDER EVERYTHING
========================= */

function renderAll() {
  renderProfile();
  renderActivity();
  renderExercises();
  renderWorkouts();
  renderChallenges();
  renderMoods();
  renderWater();
  renderSleep();
  renderHabits();
  renderPlanner();
  renderTasks();
  renderAnalytics();
  renderDashboard();
  renderAchievements();
  applyTheme();
}

/* =========================
   START APP
========================= */

if ($("activityDate")) {
  $("activityDate").value = today();
}

if ($("planDay")) {
  $("planDay").value = today();
}

renderAll();

console.log("FitTrack 2026 V7 loaded successfully.");