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

    if (!saved || typeof saved !== "object") {
      return structuredClone(defaultData);
    }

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
      completedChallenges: Array.isArray(saved.completedChallenges)
        ? saved.completedChallenges
        : []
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

  const pageTitle = $("pageTitle");

  if (pageTitle) {
    pageTitle.textContent = navButton
      ? navButton.textContent.trim()
      : "Dashboard";
  }

  $("sidebar")?.classList.remove("open");
  $("mobileScrim")?.classList.remove("visible");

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

$("menuBtn")?.addEventListener("click", () => {
  $("sidebar")?.classList.toggle("open");
  $("mobileScrim")?.classList.toggle("visible");
});

$("mobileScrim")?.addEventListener("click", () => {
  $("sidebar")?.classList.remove("open");
  $("mobileScrim")?.classList.remove("visible");
});

$("profileButton")?.addEventListener("click", () => {
  openPage("settings");
});

/* =========================================
   DATE AND CLOCK
========================================= */

function updateClock() {
  const now = new Date();

  if ($("todayLabel")) {
    $("todayLabel").textContent = now.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short"
    });
  }

  if ($("fullDate")) {
    $("fullDate").textContent = now.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long"
    });
  }

  if ($("clockNow")) {
    $("clockNow").textContent = now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit"
    });
  }
}

updateClock();
setInterval(updateClock, 30000);

/* =========================================
   PROFILE AND THEME
========================================= */

function applyTheme() {
  document.body.classList.toggle("light", data.theme === "light");

  if ($("themeBtn")) {
    $("themeBtn").textContent = data.theme === "light" ? "☾" : "☼";
  }
}

function toggleTheme() {
  data.theme = data.theme === "light" ? "dark" : "light";

  saveData();
  applyTheme();
  showToast("Appearance updated.");
}

$("themeBtn")?.addEventListener("click", toggleTheme);
$("settingsTheme")?.addEventListener("click", toggleTheme);

$("saveName")?.addEventListener("click", () => {
  data.name = $("displayName").value.trim();

  saveData();
  renderProfile();

  showToast("Profile updated.");
});

function renderProfile() {
  const name = data.name || "Your workspace";

  if ($("sideName")) $("sideName").textContent = name;
  if ($("displayName")) $("displayName").value = data.name || "";

  const initials = data.name
    ? data.name.split(/\s+/).slice(0, 2)
        .map(word => word[0]).join("").toUpperCase()
    : "FT";

  if ($("profileButton")) {
    $("profileButton").textContent = initials;
    $("profileButton").title = name;
  }

  document.title = "FitTrack 2026";
}
