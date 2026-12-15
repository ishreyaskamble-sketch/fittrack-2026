/* =========================================
   FITTRACK 2026 — V5 STUDIO
   Complete application JavaScript
========================================= */

const $ = (id) => document.getElementById(id);

const STORAGE_KEY = "fittrack_2026_v5_data";

const defaultData = {
  name: "",
  theme: "dark",
  activities: [],
  habits: [
    { id: 1, name: "Take a movement break", done: false },
    { id: 2, name: "Spend time outdoors", done: false },
    { id: 3, name: "Make time to relax", done: false }
  ],
  water: [],
  moods: [],
  sleep: [],
  plans: [],
  tasks: [],
  workout: [],
  completedChallenges: []
};

let data = loadData();

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object") return structuredClone(defaultData);

    return {
      ...structuredClone(defaultData),
      ...saved,
      activities: Array.isArray(saved.activities) ? saved.activities : [],
      habits: Array.isArray(saved.habits) ? saved.habits : [],
      water: Array.isArray(saved.water) ? saved.water : [],
      moods: Array.isArray(saved.moods) ? saved.moods : [],
      sleep: Array.isArray(saved.sleep) ? saved.sleep : [],
      plans: Array.isArray(saved.plans) ? saved.plans : [],
      tasks: Array.isArray(saved.tasks) ? saved.tasks : [],
      workout: Array.isArray(saved.workout) ? saved.workout : [],
      completedChallenges: Array.isArray(saved.completedChallenges) ? saved.completedChallenges : []
    };
  } catch (error) {
    console.error("Could not load FitTrack data:", error);
    return structuredClone(defaultData);
  }
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    showToast("Could not save data. Browser storage may be full.");
  }
}

function uid() {
  return Date.now() + Math.floor(Math.random() * 10000);
}

function today() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

function formatDate(dateString) {
  if (!dateString) return "No date";

  const date = new Date(dateString + "T12:00:00");

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function getTodayActivities() {
  return data.activities.filter(item => item.date === today());
}

function getTodayWater() {
  return data.water
    .filter(item => item.date === today())
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);
}

function getTodayHabits() {
  return data.habits.filter(item => item.done).length;
}

/* =========================================
   NAVIGATION
========================================= */

function openPage(pageName) {
  const page = $(pageName);

  if (!page || !page.classList.contains("page")) return;

  document.querySelectorAll(".page").forEach(section => {
    section.classList.remove("active");
  });

  page.classList.add("active");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageName
    );
  });

  const navButton = document.querySelector(
    `.nav-link[data-page="${pageName}"]`
  );

  $("pageTitle").textContent = navButton
    ? navButton.textContent.trim()
    : "Dashboard";

  $("sidebar").classList.remove("open");
  $("mobileScrim").classList.remove("visible");

  window.scrollTo({ top: 0, behavior: "smooth" });

  renderAll();
}

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.go);
  });
});

$("menuBtn").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
  $("mobileScrim").classList.toggle("visible");
});

$("mobileScrim").addEventListener("click", () => {
  $("sidebar").classList.remove("open");
  $("mobileScrim").classList.remove("visible");
});

$("profileButton").addEventListener("click", () => {
  openPage("settings");
});

/* =========================================
   DATE AND CLOCK
========================================= */

function updateClock() {
  const now = new Date();

  $("todayLabel").textContent = now.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short"
  });

  $("fullDate").textContent = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });

  $("clockNow").textContent = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

updateClock();
setInterval(updateClock, 30000);

/* =========================================
   PROFILE AND THEME
========================================= */

function applyTheme() {
  document.body.classList.toggle("light", data.theme === "light");
  $("themeBtn").textContent = data.theme === "light" ? "☾" : "☼";
}

function toggleTheme() {
  data.theme = data.theme === "light" ? "dark" : "light";
  saveData();
  applyTheme();
  showToast("Appearance updated.");
}

$("themeBtn").addEventListener("click", toggleTheme);
$("settingsTheme").addEventListener("click", toggleTheme);

$("saveName").addEventListener("click", () => {
  data.name = $("displayName").value.trim();

  saveData();
  renderProfile();

  showToast("Profile updated.");
});

function renderProfile() {
  const name = data.name || "Your workspace";

  $("sideName").textContent = name;
  $("displayName").value = data.name || "";

  const initials = data.name
    ? data.name.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase()
    : "FT";

  $("profileButton").textContent = initials;
  $("profileButton").title = name;

  document.title = "FitTrack 2026";
}

/* =========================================
   ACTIVITY TRACKER
========================================= */

$("activityDate").value = today();

$("activityForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("activityName").value.trim();
  const type = $("activityType").value;
  const duration = Number($("activityDuration").value);
  const date = $("activityDate").value;

  if (!name || !date || !Number.isFinite(duration) || duration < 1 || duration > 600) {
    showToast("Please enter valid activity details.");
    return;
  }

  data.activities.unshift({
    id: uid(),
    name,
    type,
    duration,
    date
  });

  saveData();
  $("activityForm").reset();
  $("activityDate").value = today();

  renderAll();
  showToast("Activity saved successfully.");
});

function deleteActivity(id) {
  data.activities = data.activities.filter(item => item.id !== id);
  saveData();
  renderAll();
  showToast("Activity deleted.");
}

function renderActivities() {
  const totalMinutes = data.activities.reduce(
    (sum, item) => sum + Number(item.duration || 0), 0
  );

  const types = new Set(data.activities.map(item => item.type));

  $("activityCount").textContent = data.activities.length;
  $("activityMinutes").textContent = totalMinutes;
  $("activityTypes").textContent = types.size;

  const history = $("activityHistory");

  if (!data.activities.length) {
    history.innerHTML = `<div class="empty-state">No activities recorded yet. Add your first activity!</div>`;
  } else {
    history.innerHTML = data.activities.map(item => `
      <div class="entry">
        <div class="entry-icon">⌁</div>
        <div class="entry-main">
          <b>${escapeHTML(item.name)}</b>
          <small>${escapeHTML(item.type)} · ${formatDate(item.date)}</small>
        </div>
        <div class="entry-side">${Number(item.duration)} min</div>
        <button class="delete-btn" data-delete-activity="${item.id}" aria-label="Delete activity">×</button>
      </div>
    `).join("");
  }

  history.querySelectorAll("[data-delete-activity]").forEach(button => {
    button.addEventListener("click", () => {
      deleteActivity(Number(button.dataset.deleteActivity));
    });
  });

  renderRecentActivities();
}

function renderRecentActivities() {
  const recent = $("recentActivity");

  if (!data.activities.length) {
    recent.innerHTML = `<div class="empty-state">Your recent activities will appear here.</div>`;
    return;
  }

  recent.innerHTML = data.activities.slice(0, 4).map(item => `
    <div class="entry">
      <div class="entry-icon">⌁</div>
      <div class="entry-main">
        <b>${escapeHTML(item.name)}</b>
        <small>${escapeHTML(item.type)} · ${formatDate(item.date)}</small>
      </div>
      <div class="entry-side">${Number(item.duration)} min</div>
    </div>
  `).join("");
}

/* =========================================
   EXERCISE LIBRARY
========================================= */

const exercises = [
  { name: "Walking", category: "Cardio", icon: "🚶", description: "A comfortable walk indoors or outdoors." },
  { name: "Cycling", category: "Cardio", icon: "🚲", description: "Enjoy a bike ride at a comfortable pace." },
  { name: "Dancing", category: "Cardio", icon: "💃", description: "Move to music you enjoy." },
  { name: "Swimming", category: "Cardio", icon: "🏊", description: "A fun water-based activity with supervision." },
  { name: "Easy jogging", category: "Cardio", icon: "🏃", description: "Try gentle jogging if it feels comfortable." },
  { name: "Badminton", category: "Cardio", icon: "🏸", description: "Play a friendly game with others." },
  { name: "Wall push-ups", category: "Strength", icon: "💪", description: "A gentle upper-body movement using a wall." },
  { name: "Chair squats", category: "Strength", icon: "🪑", description: "Practise sitting and standing with control." },
  { name: "Bird dog", category: "Strength", icon: "🐦", description: "A gentle balance and coordination movement." },
  { name: "Calf raises", category: "Strength", icon: "🦶", description: "Rise onto your toes while holding support." },
  { name: "Gentle stretching", category: "Flexibility", icon: "🧘", description: "Stretch comfortably without forcing movement." },
  { name: "Shoulder rolls", category: "Flexibility", icon: "🔄", description: "Move your shoulders in relaxed circles." },
  { name: "Yoga flow", category: "Flexibility", icon: "🌿", description: "Explore comfortable beginner-friendly poses." },
  { name: "Ankle circles", category: "Flexibility", icon: "⭕", description: "Move your ankles gently in circles." },
  { name: "Quiet reading", category: "Relaxation", icon: "📖", description: "Take a calm break with a book." },
  { name: "Mindful pause", category: "Relaxation", icon: "🌱", description: "Pause and notice the environment around you." },
  { name: "Calm music", category: "Relaxation", icon: "🎧", description: "Listen to music you find relaxing." },
  { name: "Outdoor break", category: "Relaxation", icon: "🌳", description: "Spend a little time outside." }
];

function renderExercises() {
  const search = $("exerciseSearch").value.toLowerCase();
  const filter = $("exerciseFilter").value;

  const filtered = exercises.filter(item => {
    const matchesSearch =
      item.name.toLowerCase().includes(search) ||
      item.description.toLowerCase().includes(search);

    const matchesFilter = filter === "all" || item.category === filter;

    return matchesSearch && matchesFilter;
  });

  $("exerciseGrid").innerHTML = filtered.length
    ? filtered.map(item => `
      <article class="exercise-card">
        <div class="exercise-symbol">${item.icon}</div>
        <h3>${escapeHTML(item.name)}</h3>
        <small>${escapeHTML(item.category.toUpperCase())}</small>
        <p>${escapeHTML(item.description)}</p>
        <button class="btn btn-secondary" data-add-exercise="${escapeHTML(item.name)}">Add to routine →</button>
      </article>
    `).join("")
    : `<div class="empty-state">No matching activities found.</div>`;

  $("exerciseGrid").querySelectorAll("[data-add-exercise]").forEach(button => {
    button.addEventListener("click", () => {
      data.workout.push({
        id: uid(),
        name: button.dataset.addExercise,
        duration: 10
      });

      saveData();
      renderWorkout();
      showToast("Added to your routine.");
    });
  });
}

$("exerciseSearch").addEventListener("input", renderExercises);
$("exerciseFilter").addEventListener("change", renderExercises);

/* =========================================
   WORKOUT BUILDER
========================================= */

$("workoutForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("workoutName").value.trim();
  const duration = Number($("workoutDuration").value);

  if (!name || !Number.isFinite(duration) || duration < 1 || duration > 180) {
    showToast("Enter a valid activity and duration.");
    return;
  }

  data.workout.push({
    id: uid(),
    name,
    duration
  });

  saveData();
  $("workoutForm").reset();
  renderWorkout();
  showToast("Added to your routine.");
});

function renderWorkout() {
  const list = $("workoutList");

  if (!data.workout.length) {
    list.innerHTML = `<div class="empty-state">Your routine is empty. Add an activity to begin.</div>`;
  } else {
    list.innerHTML = data.workout.map(item => `
      <div class="entry">
        <div class="entry-icon">◈</div>
        <div class="entry-main"><b>${escapeHTML(item.name)}</b><small>Planned activity</small></div>
        <div class="entry-side">${Number(item.duration)} min</div>
        <button class="delete-btn" data-remove-workout="${item.id}" aria-label="Remove activity">×</button>
      </div>
    `).join("");
  }

  const total = data.workout.reduce(
    (sum, item) => sum + Number(item.duration || 0), 0
  );

  $("workoutTotal").textContent = total + " min";

  list.querySelectorAll("[data-remove-workout]").forEach(button => {
    button.addEventListener("click", () => {
      data.workout = data.workout.filter(
        item => item.id !== Number(button.dataset.removeWorkout)
      );

      saveData();
      renderWorkout();
    });
  });
}

$("clearWorkout").addEventListener("click", () => {
  data.workout = [];
  saveData();
  renderWorkout();
  showToast("Routine cleared.");
});

/* =========================================
   TIMER
========================================= */

let timerRemaining = 300;
let timerInterval = null;

function formatTimer(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

function updateTimerDisplay() {
  $("timerDisplay").textContent = formatTimer(timerRemaining);
}

document.querySelectorAll("[data-minutes]").forEach(button => {
  button.addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;

    timerRemaining = Number(button.dataset.minutes) * 60;
    updateTimerDisplay();
  });
});

$("timerStart").addEventListener("click", () => {
  if (timerInterval || timerRemaining <= 0) return;

  timerInterval = setInterval(() => {
    timerRemaining--;
    updateTimerDisplay();

    if (timerRemaining <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      showToast("Timer finished.");
    }
  }, 1000);
});

$("timerPause").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;
});

$("timerReset").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;
  timerRemaining = 300;
  updateTimerDisplay();
});

updateTimerDisplay();

/* =========================================
   CHALLENGES
========================================= */

const challenges = [
  { id: "walk", icon: "🚶", title: "Movement moment", description: "Find a comfortable moment to move today." },
  { id: "water", icon: "💧", title: "Hydration reminder", description: "Remember to take drink breaks during your day." },
  { id: "rest", icon: "🌙", title: "Rest and recharge", description: "Make time for a calm break." },
  { id: "outside", icon: "🌳", title: "Fresh air break", description: "Spend some time outdoors if possible." },
  { id: "stretch", icon: "🌿", title: "Gentle stretch", description: "Try a comfortable stretch break." },
  { id: "fun", icon: "🎵", title: "Fun activity", description: "Do something active that you genuinely enjoy." }
];

function renderChallenges() {
  $("challengeGrid").innerHTML = challenges.map(item => {
    const done = data.completedChallenges.includes(item.id);

    return `
      <article class="challenge-card">
        <span>${item.icon}</span>
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.description)}</p>
        <button class="btn ${done ? "btn-secondary" : "btn-primary"}" data-challenge="${item.id}">
          ${done ? "Completed ✓" : "Mark complete"}
        </button>
      </article>
    `;
  }).join("");

  $("challengeGrid").querySelectorAll("[data-challenge]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.challenge;

      if (data.completedChallenges.includes(id)) {
        data.completedChallenges = data.completedChallenges.filter(item => item !== id);
      } else {
        data.completedChallenges.push(id);
      }

      saveData();
      renderChallenges();
      renderAchievements();
    });
  });
}

/* =========================================
   WELLNESS CHECK-IN
========================================= */

$("moodForm").addEventListener("submit", event => {
  event.preventDefault();

  data.moods.unshift({
    id: uid(),
    mood: $("moodSelect").value,
    note: $("moodNote").value.trim(),
    date: today()
  });

  saveData();
  $("moodNote").value = "";

  renderMoodHistory();
  showToast("Check-in saved.");
});

function renderMoodHistory() {
  $("moodHistory").innerHTML = data.moods.length
    ? data.moods.map(item => `
      <div class="entry">
        <div class="entry-icon">♡</div>
        <div class="entry-main">
          <b>${escapeHTML(item.mood)}</b>
          <small>${formatDate(item.date)}</small>
          ${item.note ? `<small>${escapeHTML(item.note)}</small>` : ""}
        </div>
      </div>
    `).join("")
    : `<div class="empty-state">Your check-ins will appear here.</div>`;
}

/* =========================================
   WATER TRACKER
========================================= */

document.querySelectorAll("[data-water]").forEach(button => {
  button.addEventListener("click", () => {
    data.water.push({
      id: uid(),
      amount: Number(button.dataset.water),
      date: today()
    });

    saveData();
    renderWater();
    showToast("Water entry recorded.");
  });
});

$("waterUndo").addEventListener("click", () => {
  const index = data.water.map(item => item.date).lastIndexOf(today());

  if (index === -1) {
    showToast("No water entry to undo today.");
    return;
  }

  data.water.splice(index, 1);
  saveData();
  renderWater();
  showToast("Last entry removed.");
});

function renderWater() {
  $("waterTotal").textContent = getTodayWater().toLocaleString("en-IN");
}

/* =========================================
   SLEEP JOURNAL
========================================= */

$("sleepForm").addEventListener("submit", event => {
  event.preventDefault();

  const hours = Number($("sleepHours").value);

  if (!Number.isFinite(hours) || hours < 0 || hours > 24) {
    showToast("Enter a valid number of hours.");
    return;
  }

  data.sleep.unshift({
    id: uid(),
    hours,
    feeling: $("sleepFeeling").value,
    note: $("sleepNote").value.trim(),
    date: today()
  });

  saveData();
  $("sleepForm").reset();
  renderSleepHistory();
  showToast("Sleep entry saved.");
});

function renderSleepHistory() {
  $("sleepHistory").innerHTML = data.sleep.length
    ? data.sleep.map(item => `
      <div class="entry">
        <div class="entry-icon">☾</div>
        <div class="entry-main">
          <b>${Number(item.hours)} hours · ${escapeHTML(item.feeling)}</b>
          <small>${formatDate(item.date)}</small>
          ${item.note ? `<small>${escapeHTML(item.note)}</small>` : ""}
        </div>
      </div>
    `).join("")
    : `<div class="empty-state">No sleep entries yet.</div>`;
}

/* =========================================
   HABIT TRACKER
========================================= */

$("habitForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("habitInput").value.trim();

  if (!name) return;

  data.habits.push({
    id: uid(),
    name,
    done: false
  });

  saveData();
  $("habitInput").value = "";

  renderHabits();
  showToast("Habit added.");
});

function renderHabits() {
  const list = $("habitList");

  list.innerHTML = data.habits.length
    ? data.habits.map(item => `
      <div class="habit-row ${item.done ? "done" : ""}">
        <input type="checkbox" data-habit="${item.id}" ${item.done ? "checked" : ""}>
        <span>${escapeHTML(item.name)}</span>
        <button class="delete-btn" data-delete-habit="${item.id}" aria-label="Delete habit">×</button>
      </div>
    `).join("")
    : `<div class="empty-state">Add your first habit above.</div>`;

  list.querySelectorAll("[data-habit]").forEach(input => {
    input.addEventListener("change", () => {
      const habit = data.habits.find(
        item => item.id === Number(input.dataset.habit)
      );

      if (habit) habit.done = input.checked;

      saveData();
      renderHabits();
      renderDashboard();
    });
  });

  list.querySelectorAll("[data-delete-habit]").forEach(button => {
    button.addEventListener("click", () => {
      data.habits = data.habits.filter(
        item => item.id !== Number(button.dataset.deleteHabit)
      );

      saveData();
      renderHabits();
      renderDashboard();
    });
  });

  $("habitCount").textContent = `${getTodayHabits()} DONE`;
}

/* =========================================
   BREATHING SPACE
========================================= */

let breathingInterval = null;
let breathingStep = 0;

const breathingSteps = [
  { text: "Breathe in", hint: "Gently breathe in if comfortable.", duration: 4, grow: true },
  { text: "Breathe out", hint: "Slowly breathe out without forcing it.", duration: 4, grow: false }
];

function stopBreathing() {
  clearInterval(breathingInterval);
  breathingInterval = null;

  $("breathOrb").classList.remove("breathing");
  $("breathText").textContent = "Ready?";
  $("breathHint").textContent = "Start when you feel comfortable.";
}

$("breathStart").addEventListener("click", () => {
  if (breathingInterval) return;

  breathingStep = 0;

  function nextBreathStep() {
    const step = breathingSteps[breathingStep];

    $("breathText").textContent = step.text;
    $("breathHint").textContent = step.hint;

    $("breathOrb").classList.toggle("breathing", step.grow);

    breathingStep = (breathingStep + 1) % breathingSteps.length;
  }

  nextBreathStep();
  breathingInterval = setInterval(nextBreathStep, 4000);
});

$("breathStop").addEventListener("click", stopBreathing);

/* =========================================
   WEEKLY PLANNER
========================================= */

const days = [
  "Monday", "Tuesday", "Wednesday", "Thursday",
  "Friday", "Saturday", "Sunday"
];

$("planForm").addEventListener("submit", event => {
  event.preventDefault();

  const title = $("planTitle").value.trim();
  const day = $("planDay").value;
  const time = $("planTime").value;

  if (!title) return;

  data.plans.push({
    id: uid(),
    title,
    day,
    time
  });

  saveData();
  $("planForm").reset();

  renderPlanner();
  showToast("Plan added.");
});

function renderPlanner() {
  $("plannerGrid").innerHTML = days.map(day => {
    const items = data.plans.filter(item => item.day === day);

    return `
      <article class="day-card">
        <h3>${day}</h3>
        ${items.length ? items.map(item => `
          <div class="entry">
            <div class="entry-main">
              <b>${escapeHTML(item.title)}</b>
              <small>${escapeHTML(item.time || "Time not set")}</small>
            </div>
            <button class="delete-btn" data-delete-plan="${item.id}" aria-label="Delete plan">×</button>
          </div>
        `).join("") : `<div class="empty-state">Nothing planned</div>`}
      </article>
    `;
  }).join("");

  $("plannerGrid").querySelectorAll("[data-delete-plan]").forEach(button => {
    button.addEventListener("click", () => {
      data.plans = data.plans.filter(
        item => item.id !== Number(button.dataset.deletePlan)
      );

      saveData();
      renderPlanner();
    });
  });
}

/* =========================================
   TASK MANAGER
========================================= */

$("taskForm").addEventListener("submit", event => {
  event.preventDefault();

  const title = $("taskInput").value.trim();

  if (!title) return;

  data.tasks.push({
    id: uid(),
    title,
    done: false
  });

  saveData();
  $("taskInput").value = "";

  renderTasks();
});

function renderTasks() {
  $("taskCount").textContent = `${data.tasks.length} TASKS`;

  $("taskList").innerHTML = data.tasks.length
    ? data.tasks.map(item => `
      <div class="habit-row ${item.done ? "done" : ""}">
        <input type="checkbox" data-task="${item.id}" ${item.done ? "checked" : ""}>
        <span>${escapeHTML(item.title)}</span>
        <button class="delete-btn" data-delete-task="${item.id}" aria-label="Delete task">×</button>
      </div>
    `).join("")
    : `<div class="empty-state">No tasks yet. Add one above.</div>`;

  $("taskList").querySelectorAll("[data-task]").forEach(input => {
    input.addEventListener("change", () => {
      const task = data.tasks.find(
        item => item.id === Number(input.dataset.task)
      );

      if (task) task.done = input.checked;

      saveData();
      renderTasks();
    });
  });

  $("taskList").querySelectorAll("[data-delete-task]").forEach(button => {
    button.addEventListener("click", () => {
      data.tasks = data.tasks.filter(
        item => item.id !== Number(button.dataset.deleteTask)
      );

      saveData();
      renderTasks();
    });
  });
}

/* =========================================
   ANALYTICS
========================================= */

function getLastSevenDays() {
  const result = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);

    const key = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");

    const minutes = data.activities
      .filter(item => item.date === key)
      .reduce((sum, item) => sum + Number(item.duration || 0), 0);

    result.push({
      key,
      label: date.toLocaleDateString("en-IN", { weekday: "short" }),
      minutes
    });
  }

  return result;
}

function renderChart(targetId) {
  const target = $(targetId);
  const daysData = getLastSevenDays();

  const max = Math.max(1, ...daysData.map(item => item.minutes));

  target.innerHTML = daysData.map(item => {
    const height = Math.max(3, (item.minutes / max) * 100);

    return `
      <div class="chart-column" title="${item.minutes} minutes">
        <div class="chart-bar" style="height:${height}%"></div>
        <small>${item.label}</small>
      </div>
    `;
  }).join("");
}

function renderAnalytics() {
  const totalMinutes = data.activities.reduce(
    (sum, item) => sum + Number(item.duration || 0), 0
  );

  const average = data.activities.length
    ? Math.round(totalMinutes / data.activities.length)
    : 0;

  $("analyticsSessions").textContent = data.activities.length;
  $("analyticsMinutes").textContent = totalMinutes;
  $("analyticsAverage").textContent = average + " min";
  $("analyticsHabits").textContent = getTodayHabits();

  renderChart("analyticsChart");

  const types = {};

  data.activities.forEach(item => {
    types[item.type] = (types[item.type] || 0) + Number(item.duration || 0);
  });

  const entries = Object.entries(types);
  const max = Math.max(1, ...entries.map(item => item[1]));

  $("typeBreakdown").innerHTML = entries.length
    ? entries.map(([name, minutes]) => `
      <div class="breakdown-row">
        <span>${escapeHTML(name)}</span>
        <div class="breakdown-track"><i style="width:${minutes / max * 100}%"></i></div>
        <b>${minutes}</b>
      </div>
    `).join("")
    : `<div class="empty-state">Log activities to see your breakdown.</div>`;
}

/* =========================================
   ACHIEVEMENTS
========================================= */

function renderAchievements() {
  const achievements = [
    {
      title: "First step",
      description: "Record your first activity.",
      unlocked: data.activities.length >= 1,
      icon: "01"
    },
    {
      title: "Activity explorer",
      description: "Record five activities.",
      unlocked: data.activities.length >= 5,
      icon: "05"
    },
    {
      title: "Routine builder",
      description: "Add three habits.",
      unlocked: data.habits.length >= 3,
      icon: "03"
    },
    {
      title: "Planner starter",
      description: "Add your first weekly plan.",
      unlocked: data.plans.length >= 1,
      icon: "↗"
    },
    {
      title: "Check-in complete",
      description: "Save a wellness check-in.",
      unlocked: data.moods.length >= 1,
      icon: "♡"
    },
    {
      title: "Challenge explorer",
      description: "Complete a friendly challenge.",
      unlocked: data.completedChallenges.length >= 1,
      icon: "✦"
    }
  ];

  $("achievementGrid").innerHTML = achievements.map(item => `
    <article class="achievement-card">
      <span>${item.unlocked ? "✓" : item.icon}</span>
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.description)}</p>
      <small class="${item.unlocked ? "unlocked" : ""}">
        ${item.unlocked ? "UNLOCKED" : "NOT YET UNLOCKED"}
      </small>
    </article>
  `).join("");
}

/* =========================================
   DASHBOARD
========================================= */

function renderDashboard() {
  $("statSessions").textContent = data.activities.length;

  const totalMinutes = data.activities.reduce(
    (sum, item) => sum + Number(item.duration || 0), 0
  );

  $("statMinutes").textContent = totalMinutes;
  $("statHabits").textContent = getTodayHabits();
  $("statWater").textContent = getTodayWater() + " ml";

  const done = getTodayHabits();
  const total = data.habits.length;

  $("habitSummary").textContent = `${done}/${total}`;

  $("habitBar").style.width = total
    ? `${done / total * 100}%`
    : "0%";

  $("habitMessage").textContent = total
    ? `${done} of ${total} habits completed.`
    : "Add a few habits to start tracking your routine.";

  renderChart("weekChart");
}

/* =========================================
   EXPORT AND IMPORT
========================================= */

$("exportData").addEventListener("click", () => {
  const backup = JSON.stringify(data, null, 2);
  const blob = new Blob([backup], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "fittrack-2026-backup.json";
  link.click();

  URL.revokeObjectURL(url);
  showToast("Backup downloaded.");
});

$("importData").addEventListener("change", async event => {
  const file = event.target.files[0];

  if (!file) return;

  try {
    const imported = JSON.parse(await file.text());

    if (!imported || typeof imported !== "object" || Array.isArray(imported)) {
      throw new Error("Invalid backup");
    }

    const arrayFields = [
      "activities", "habits", "water", "moods",
      "sleep", "plans", "tasks", "workout", "completedChallenges"
    ];

    for (const field of arrayFields) {
      if (imported[field] !== undefined && !Array.isArray(imported[field])) {
        throw new Error("Invalid backup structure");
      }
    }

    data = {
      ...structuredClone(defaultData),
      ...imported
    };

    saveData();
    renderAll();
    showToast("Backup imported.");
  } catch (error) {
    showToast("This backup file is not valid.");
  }

  event.target.value = "";
});

/* =========================================
   RESET DATA
========================================= */

$("resetData").addEventListener("click", () => {
  const confirmed = confirm(
    "This will permanently clear all FitTrack data saved in this browser. Continue?"
  );

  if (!confirmed) return;

  data = structuredClone(defaultData);

  saveData();
  applyTheme();
  renderAll();

  showToast("FitTrack data has been reset.");
});

/* =========================================
   RENDER EVERYTHING
========================================= */

function renderAll() {
  renderProfile();
  applyTheme();

  renderActivities();
  renderExercises();
  renderWorkout();
  renderChallenges();
  renderMoodHistory();
  renderWater();
  renderSleepHistory();
  renderHabits();
  renderPlanner();
  renderTasks();
  renderDashboard();
  renderAnalytics();
  renderAchievements();
}

/* =========================================
   START APP
========================================= */

renderAll();

console.log("FitTrack 2026 V5 loaded successfully.");