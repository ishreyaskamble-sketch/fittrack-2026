"use strict";

/* ==========================================
   FITTRACK ULTRA 2026
   Complete browser application engine
========================================== */

const $ = id => document.getElementById(id);
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[c]));

const defaults = {
  profile:{name:"Athlete",email:""},
  theme:"dark",
  workouts:[],
  activities:[],
  goals:[],
  water:{},
  sleep:[],
  habits:[
    {id:uid(),name:"Take a movement break",done:false},
    {id:uid(),name:"Spend time outdoors",done:false},
    {id:uid(),name:"Drink water regularly",done:false},
    {id:uid(),name:"Make time to relax",done:false}
  ],
  meals:[],
  journal:[],
  reminders:[],
  notices:[],
  favourites:[],
  customExercises:[],
  calendarMonth:new Date().getMonth(),
  calendarYear:new Date().getFullYear()
};

function loadData(){
  try{
    const saved=JSON.parse(localStorage.getItem("fittrackUltra2026"));
    if(!saved || typeof saved!=="object") return structuredClone(defaults);
    return {
      ...structuredClone(defaults),
      ...saved,
      profile:{...defaults.profile,...saved.profile},
      workouts:Array.isArray(saved.workouts)?saved.workouts:[],
      activities:Array.isArray(saved.activities)?saved.activities:[],
      goals:Array.isArray(saved.goals)?saved.goals:[],
      sleep:Array.isArray(saved.sleep)?saved.sleep:[],
      habits:Array.isArray(saved.habits)?saved.habits:structuredClone(defaults.habits),
      meals:Array.isArray(saved.meals)?saved.meals:[],
      journal:Array.isArray(saved.journal)?saved.journal:[],
      reminders:Array.isArray(saved.reminders)?saved.reminders:[],
      notices:Array.isArray(saved.notices)?saved.notices:[],
      favourites:Array.isArray(saved.favourites)?saved.favourites:[],
      customExercises:Array.isArray(saved.customExercises)?saved.customExercises:[],
      water:saved.water && typeof saved.water==="object"?saved.water:{}
    };
  }catch(error){
    console.warn("Could not load saved data:",error);
    return structuredClone(defaults);
  }
}

let data=loadData();

function save(){
  try{
    localStorage.setItem("fittrackUltra2026",JSON.stringify(data));
  }catch(error){
    toast("Storage is full. Download a backup and clear old records.");
  }
}

function toast(message){
  const el=$("toast");
  if(!el) return;
  el.textContent=message;
  el.classList.add("show");
  clearTimeout(toast.timeout);
  toast.timeout=setTimeout(()=>el.classList.remove("show"),2600);
}

function setText(id,value){
  const el=$(id);
  if(el) el.textContent=value;
}

function setHTML(id,value){
  const el=$(id);
  if(el) el.innerHTML=value;
}

function addNotice(message){
  data.notices.unshift({
    id:uid(),message,
    date:new Date().toISOString(),
    read:false
  });
  data.notices=data.notices.slice(0,60);
  save();
  renderNotices();
}

function todayWorkouts(){
  return data.workouts.filter(x=>x.date===today());
}

function todayActivities(){
  return data.activities.filter(x=>x.date===today());
}

function todayWater(){
  return Number(data.water[today()]||0);
}

function habitPercent(){
  if(!data.habits.length) return 0;
  return Math.round(data.habits.filter(x=>x.done).length/data.habits.length*100);
}

function totalMinutes(){
  return [...data.workouts,...data.activities]
    .reduce((sum,x)=>sum+Number(x.minutes||0),0);
}

function dateLabel(){
  return new Date().toLocaleDateString(undefined,{
    weekday:"long",day:"numeric",month:"long",year:"numeric"
  });
}

/* ==========================================
   NAVIGATION
========================================== */

function showPage(page){
  const target=$(page);
  if(!target || !target.classList.contains("page")) page="dashboard";

  document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
  $(page).classList.add("active");

  document.querySelectorAll("#nav a").forEach(a=>{
    a.classList.toggle("active",a.dataset.page===page);
  });

  history.replaceState(null,"","#"+page);
  $("sidebar")?.classList.remove("mobile-open");
  renderPage(page);
  window.scrollTo({top:0,behavior:"smooth"});
}

document.querySelectorAll("#nav a").forEach(link=>{
  link.addEventListener("click",event=>{
    event.preventDefault();
    showPage(link.dataset.page);
  });
});

document.addEventListener("click",event=>{
  const button=event.target.closest("[data-go]");
  if(button) showPage(button.dataset.go);
});

$("openNav")?.addEventListener("click",()=>$("sidebar").classList.add("mobile-open"));
$("closeNav")?.addEventListener("click",()=>$("sidebar").classList.remove("mobile-open"));

/* ==========================================
   THEME
========================================== */

function applyTheme(){
  document.body.classList.toggle("light-theme",data.theme==="light");
  setText("themeToggle",data.theme==="dark"?"☼":"☾");
}

function changeTheme(theme){
  data.theme=theme;
  save();
  applyTheme();
  toast(theme==="dark"?"Dark mode enabled":"Light mode enabled");
}

$("themeToggle")?.addEventListener("click",()=>{
  changeTheme(data.theme==="dark"?"light":"dark");
});
$("darkMode")?.addEventListener("click",()=>changeTheme("dark"));
$("lightMode")?.addEventListener("click",()=>changeTheme("light"));

/* ==========================================
   DASHBOARD AND CHARTS
========================================== */

function getDailyMinutes(days){
  const result=[];
  for(let i=days-1;i>=0;i--){
    const d=new Date();
    d.setDate(d.getDate()-i);
    const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    const total=[...data.workouts,...data.activities]
      .filter(x=>x.date===key)
      .reduce((s,x)=>s+Number(x.minutes||0),0);
    result.push({
      key,
      label:d.toLocaleDateString(undefined,{weekday:"short"}),
      total
    });
  }
  return result;
}

function renderChart(id,days=7){
  const el=$(id);
  if(!el) return;
  const items=getDailyMinutes(days);
  const max=Math.max(10,...items.map(x=>x.total));

  el.innerHTML=items.map(x=>{
    const height=x.total?Math.max(4,x.total/max*100):2;
    return `<div class="chart-col" title="${escapeHTML(x.key)}: ${x.total} minutes">
      <span>${x.total||""}</span>
      <div class="chart-bar" style="height:${height}%"></div>
      <small>${escapeHTML(x.label)}</small>
    </div>`;
  }).join("");
}

function renderRecent(){
  const records=[
    ...data.workouts.map(x=>({...x,type:"Workout",icon:"◈"})),
    ...data.activities.map(x=>({...x,type:"Activity",icon:"⌁"}))
  ].sort((a,b)=>new Date(b.created||b.date)-new Date(a.created||a.date)).slice(0,6);

  setHTML("recentActivity",records.length?records.map(x=>`
    <div class="record-item">
      <div><strong>${x.icon} ${escapeHTML(x.name)}</strong>
      <small>${escapeHTML(x.type)} · ${escapeHTML(x.date)}</small></div>
      <b>${Number(x.minutes||0)} min</b>
    </div>`).join(""):`<p class="muted">No activity recorded yet.</p>`);
}

function renderDashboard(){
  const name=data.profile.name||"Athlete";
  setText("welcomeName",name);
  setText("sideUser",name);
  setText("topUser",name.charAt(0).toUpperCase());
  setText("dateNow",dateLabel());
  setText("todayLabel",today());

  setText("dashWorkouts",todayWorkouts().length);
  setText("dashMinutes",[
    ...todayWorkouts(),...todayActivities()
  ].reduce((s,x)=>s+Number(x.minutes||0),0));
  setText("dashWater",todayWater());
  setText("dashHabits",habitPercent()+"%");
  setText("ringPercent",habitPercent()+"%");

  const ring=$("habitRing");
  if(ring) ring.style.setProperty("--progress",habitPercent()+"%");

  setText("ringDescription",
    habitPercent()===100?"You've completed today's habits!":"Every small step counts."
  );

  renderChart("dashChart",Number($("chartRange")?.value||7));
  renderRecent();
}

$("chartRange")?.addEventListener("change",()=>{
  renderChart("dashChart",Number($("chartRange").value));
});

/* ==========================================
   TRAINING STUDIO
========================================== */

const categories=[
  {name:"Cardio",icon:"🏃",description:"Walking, cycling and active play"},
  {name:"Strength",icon:"💪",description:"Bodyweight and resistance ideas"},
  {name:"Mobility",icon:"🧘",description:"Stretching and comfortable movement"},
  {name:"Relaxation",icon:"🌿",description:"Gentle recovery and calm sessions"}
];

function renderCategories(){
  setHTML("trainingCategories",categories.map(c=>`
    <button class="category-card" data-category="${c.name}">
      <span>${c.icon}</span><strong>${c.name}</strong><small>${c.description}</small>
    </button>`).join(""));
}

$("trainingCategories")?.addEventListener("click",event=>{
  const btn=event.target.closest("[data-category]");
  if(!btn) return;
  showPage("library");
  $("exerciseCategory").value=btn.dataset.category;
  renderExercises();
});

function saveWorkout(name,minutes,category){
  if(!name || !Number.isFinite(minutes) || minutes<1 || minutes>1440){
    toast("Enter a session name and a valid duration.");
    return false;
  }
  data.workouts.unshift({
    id:uid(),name,minutes,category:category||"Training",
    date:today(),created:new Date().toISOString()
  });
  save();
  addNotice("Training session recorded: "+name);
  refresh();
  toast("Training session saved!");
  return true;
}

function renderTrainingHistory(){
  const items=[...data.workouts].sort((a,b)=>b.created.localeCompare(a.created));
  setHTML("trainingHistory",items.length?items.map(x=>`
    <div class="record-item">
      <div><strong>◈ ${escapeHTML(x.name)}</strong>
      <small>${escapeHTML(x.date)} · ${escapeHTML(x.category||"Training")}</small></div>
      <span>${x.minutes} min</span>
      <button class="delete-btn" data-delete-workout="${x.id}">DELETE</button>
    </div>`).join(""):`<p class="muted">Your training records will appear here.</p>`);
}

$("openBuilder")?.addEventListener("click",()=>{
  openModal(`
    <span class="overline">SESSION BUILDER</span>
    <h2>Create a session</h2>
    <form id="workoutForm">
      <label>Session name</label>
      <input name="name" required maxlength="60" placeholder="e.g. Evening walk">
      <label>Category</label>
      <select name="category">
        <option>Cardio</option><option>Strength</option>
        <option>Mobility</option><option>Relaxation</option><option>Other</option>
      </select>
      <label>Duration in minutes</label>
      <input name="minutes" type="number" min="1" max="1440" required placeholder="20">
      <button class="gradient-btn" type="submit">SAVE SESSION</button>
    </form>
  `);

  $("workoutForm").addEventListener("submit",event=>{
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const ok=saveWorkout(
      form.get("name").trim(),
      Number(form.get("minutes")),
      form.get("category")
    );
    if(ok) closeModal();
  });
});

$("trainingHistory")?.addEventListener("click",event=>{
  const btn=event.target.closest("[data-delete-workout]");
  if(!btn) return;
  data.workouts=data.workouts.filter(x=>x.id!==btn.dataset.deleteWorkout);
  save();refresh();toast("Workout record deleted");
});

/* STOPWATCH */

let stopwatchSeconds=0;
let stopwatchInterval=null;

function displayStopwatch(){
  const h=String(Math.floor(stopwatchSeconds/3600)).padStart(2,"0");
  const m=String(Math.floor(stopwatchSeconds%3600/60)).padStart(2,"0");
  const s=String(stopwatchSeconds%60).padStart(2,"0");
  setText("sessionTimer",`${h}:${m}:${s}`);
}

$("sessionStart")?.addEventListener("click",()=>{
  if(stopwatchInterval) return;
  stopwatchInterval=setInterval(()=>{
    stopwatchSeconds++;
    displayStopwatch();
  },1000);
});

$("sessionPause")?.addEventListener("click",()=>{
  clearInterval(stopwatchInterval);
  stopwatchInterval=null;
});

$("sessionReset")?.addEventListener("click",()=>{
  clearInterval(stopwatchInterval);
  stopwatchInterval=null;
  stopwatchSeconds=0;
  displayStopwatch();
});

/* ==========================================
   EXERCISE LIBRARY
========================================== */

const starterExercises=[
  ["Brisk walking","Cardio","🚶","A comfortable indoor or outdoor walk."],
  ["Cycling","Cardio","🚴","Enjoy a bike ride at a comfortable pace."],
  ["Dancing","Cardio","💃","Move to music you enjoy."],
  ["Swimming","Cardio","🏊","Enjoy a swim in a supervised pool."],
  ["Wall push-ups","Strength","💪","A supported upper-body movement."],
  ["Bodyweight squats","Strength","🏋️","A simple lower-body movement."],
  ["Resistance band row","Strength","🪢","A gentle resistance-band exercise."],
  ["Bird dog","Strength","🐦","A controlled balance movement."],
  ["Gentle stretching","Mobility","🧘","Move gently within a comfortable range."],
  ["Shoulder circles","Mobility","⭕","Slow, comfortable shoulder movement."],
  ["Yoga flow","Mobility","🌸","A gentle sequence of movements."],
  ["Ankle mobility","Mobility","🦶","Comfortable ankle movement."],
  ["Quiet breathing","Relaxation","🌿","Take a comfortable pause."],
  ["Nature break","Relaxation","🌳","Spend a little time outdoors."],
  ["Mindful listening","Relaxation","🎧","Listen to calming sounds."],
  ["Gentle rest","Relaxation","☁️","Take a break and recharge."]
].map(x=>({name:x[0],category:x[1],icon:x[2],description:x[3]}));

function allExercises(){
  return [...starterExercises,...data.customExercises];
}

function renderExercises(){
  const search=($("exerciseSearch")?.value||"").toLowerCase();
  const category=$("exerciseCategory")?.value||"All";

  const items=allExercises().filter(x=>
    (category==="All"||x.category===category)&&
    (x.name.toLowerCase().includes(search)||x.description.toLowerCase().includes(search))
  );

  setHTML("exerciseGrid",items.length?items.map(x=>{
    const key=x.name.toLowerCase();
    const fav=data.favourites.includes(key);
    return `<article class="exercise-card">
      <div class="exercise-icon">${x.icon}</div>
      <h3>${escapeHTML(x.name)}</h3>
      <p>${escapeHTML(x.description)}</p>
      <span class="exercise-tag">${escapeHTML(x.category)}</span>
      <button class="outline-btn" data-favourite="${escapeHTML(key)}">${fav?"★ SAVED":"☆ SAVE FAVOURITE"}</button>
      <button class="text-btn exercise-log" data-log-exercise="${escapeHTML(x.name)}" data-log-category="${escapeHTML(x.category)}">LOG SESSION →</button>
    </article>`;
  }).join(""):`<p class="muted">No matching activities found.</p>`);
}

$("exerciseSearch")?.addEventListener("input",renderExercises);
$("exerciseCategory")?.addEventListener("change",renderExercises);

$("exerciseGrid")?.addEventListener("click",event=>{
  const fav=event.target.closest("[data-favourite]");
  if(fav){
    const key=fav.dataset.favourite;
    data.favourites=data.favourites.includes(key)
      ?data.favourites.filter(x=>x!==key):[...data.favourites,key];
    save();renderExercises();
    return;
  }

  const log=event.target.closest("[data-log-exercise]");
  if(log){
    const name=log.dataset.logExercise;
    const category=log.dataset.logCategory;
    openModal(`
      <span class="overline">LOG MOVEMENT</span>
      <h2>${escapeHTML(name)}</h2>
      <form id="quickWorkoutForm">
        <label>Duration in minutes</label>
        <input name="minutes" type="number" min="1" max="1440" required placeholder="20">
        <button class="gradient-btn" type="submit">SAVE SESSION</button>
      </form>
    `);
    $("quickWorkoutForm").addEventListener("submit",event=>{
      event.preventDefault();
      const minutes=Number(new FormData(event.currentTarget).get("minutes"));
      if(saveWorkout(name,minutes,category)) closeModal();
    });
  }
});

$("addExercise")?.addEventListener("click",()=>{
  const name=$("newExercise").value.trim();
  if(!name||name.length>60) return toast("Enter an activity name (up to 60 characters).");
  if(allExercises().some(x=>x.name.toLowerCase()===name.toLowerCase())) return toast("That activity already exists.");

  data.customExercises.push({
    name,category:$("newExerciseCategory").value,
    icon:"✦",description:"Your own custom activity."
  });
  $("newExercise").value="";
  save();renderExercises();toast("Custom activity added!");
});

/* ==========================================
   ACTIVITY TRACKER
========================================== */

$("saveActivity")?.addEventListener("click",()=>{
  const name=$("activityName").value.trim();
  const minutes=Number($("activityMinutes").value);
  const steps=Number($("activitySteps").value||0);

  if(!name||!Number.isFinite(minutes)||minutes<1||minutes>1440||
    !Number.isFinite(steps)||steps<0||steps>1000000){
    return toast("Enter a name and valid activity details.");
  }

  data.activities.unshift({
    id:uid(),name,minutes,steps,date:today(),
    created:new Date().toISOString()
  });

  $("activityName").value="";
  $("activityMinutes").value="";
  $("activitySteps").value="";
  save();
  addNotice("Activity recorded: "+name);
  refresh();
  toast("Activity saved!");
});

function renderActivity(){
  const records=data.activities;
  const steps=records.reduce((s,x)=>s+Number(x.steps||0),0);
  const minutes=records.reduce((s,x)=>s+Number(x.minutes||0),0);
  setText("totalActivityMinutes",minutes);
  setText("totalActivitySteps",steps.toLocaleString());

  const filter=$("activityFilter")?.value||"all";
  const filtered=records.filter(x=>{
    if(filter==="today") return x.date===today();
    if(filter==="week"){
      const age=(new Date(today()+"T00:00:00")-new Date(x.date+"T00:00:00"))/86400000;
      return age>=0&&age<7;
    }
    return true;
  });

  setHTML("activityHistory",filtered.length?filtered.map(x=>`
    <div class="record-item">
      <div><strong>⌁ ${escapeHTML(x.name)}</strong>
      <small>${x.date} · ${Number(x.steps||0).toLocaleString()} steps</small></div>
      <b>${x.minutes} min</b>
      <button class="delete-btn" data-delete-activity="${x.id}">DELETE</button>
    </div>`).join(""):`<p class="muted">No activity records found.</p>`);
}

$("activityFilter")?.addEventListener("change",renderActivity);

$("activityHistory")?.addEventListener("click",event=>{
  const btn=event.target.closest("[data-delete-activity]");
  if(!btn) return;
  data.activities=data.activities.filter(x=>x.id!==btn.dataset.deleteActivity);
  save();refresh();toast("Activity removed");
});

/* ==========================================
   GOALS
========================================== */

$("createGoal")?.addEventListener("click",()=>{
  const name=$("goalName").value.trim();
  const target=Number($("goalTarget").value);
  if(!name||!Number.isFinite(target)||target<1||target>1000000){
    return toast("Enter a goal name and a positive target.");
  }

  data.goals.push({
    id:uid(),name,target,unit:$("goalUnit").value,
    progress:0,created:today()
  });
  $("goalName").value="";
  $("goalTarget").value="";
  save();renderGoals();
  addNotice("A new goal was created: "+name);
  toast("Goal created!");
});

function renderGoals(){
  setHTML("goalGrid",data.goals.length?data.goals.map(g=>{
    const percent=Math.min(100,Math.round(g.progress/g.target*100));
    return `<article class="goal-card">
      <h3>${escapeHTML(g.name)}</h3>
      <p>${g.progress} / ${g.target} ${escapeHTML(g.unit)} · ${percent}%</p>
      <div class="goal-progress"><div style="width:${percent}%"></div></div>
      <div class="button-row">
        <button class="outline-btn" data-goal-add="${g.id}">＋ ADD PROGRESS</button>
        <button class="delete-btn" data-goal-delete="${g.id}">DELETE</button>
      </div>
    </article>`;
  }).join(""):`<div class="panel"><p class="muted">No goals yet. Create one above.</p></div>`);
}

$("goalGrid")?.addEventListener("click",event=>{
  const add=event.target.closest("[data-goal-add]");
  const del=event.target.closest("[data-goal-delete]");

  if(add){
    const goal=data.goals.find(x=>x.id===add.dataset.goalAdd);
    if(!goal) return;
    const amount=Number(prompt("How much progress would you like to add?"));
    if(!Number.isFinite(amount)||amount<=0) return;
    goal.progress=Math.min(goal.target,goal.progress+amount);
    save();renderGoals();
    if(goal.progress>=goal.target){
      addNotice("Goal completed: "+goal.name);
      toast("Goal completed! Well done.");
    }else toast("Goal progress updated");
  }

  if(del){
    data.goals=data.goals.filter(x=>x.id!==del.dataset.goalDelete);
    save();renderGoals();toast("Goal deleted");
  }
});

/* ==========================================
   HABITS
========================================== */

function renderHabits(){
  const done=data.habits.filter(x=>x.done).length;
  const total=data.habits.length;
  setText("habitCount",`${done} / ${total}`);
  const fill=$("habitProgressFill");
  if(fill) fill.style.width=habitPercent()+"%";

  setHTML("habitList",data.habits.length?data.habits.map(h=>`
    <div class="habit-row">
      <label><input type="checkbox" data-habit="${h.id}" ${h.done?"checked":""}>
      <span>${escapeHTML(h.name)}</span></label>
      <button class="delete-btn" data-habit-delete="${h.id}">DELETE</button>
    </div>`).join(""):`<p class="muted">Add a habit to begin your checklist.</p>`);
}

$("createHabit")?.addEventListener("click",()=>{
  const name=$("habitName").value.trim();
  if(!name||name.length>70) return toast("Enter a habit name (up to 70 characters).");
  data.habits.push({id:uid(),name,done:false});
  $("habitName").value="";
  save();renderHabits();renderDashboard();toast("Habit added");
});

$("habitList")?.addEventListener("change",event=>{
  const box=event.target.closest("[data-habit]");
  if(!box) return;
  const habit=data.habits.find(x=>x.id===box.dataset.habit);
  if(!habit) return;
  habit.done=box.checked;
  save();renderHabits();renderDashboard();
});

$("habitList")?.addEventListener("click",event=>{
  const btn=event.target.closest("[data-habit-delete]");
  if(!btn) return;
  data.habits=data.habits.filter(x=>x.id!==btn.dataset.habitDelete);
  save();renderHabits();renderDashboard();
});

/* ==========================================
   FOOD JOURNAL
========================================== */

const foodIdeas=[
  ["🥣","Oats and fruit","Breakfast idea"],
  ["🥗","Vegetable salad","Colourful meal idea"],
  ["🍚","Rice and lentils","Balanced meal idea"],
  ["🥪","Vegetable sandwich","Snack idea"],
  ["🍌","Banana and yoghurt","Snack idea"],
  ["🥕","Vegetable soup","Meal idea"],
  ["🍎","Seasonal fruit","Snack idea"],
  ["🫘","Beans and vegetables","Meal idea"]
];

function renderFood(){
  setHTML("foodSuggestions",foodIdeas.map(x=>`
    <div class="food-card">
      <div class="exercise-icon">${x[0]}</div>
      <h3>${x[1]}</h3><p class="muted">${x[2]}</p>
    </div>`).join(""));

  setHTML("mealHistory",data.meals.length?data.meals.map(m=>`
    <div class="record-item">
      <div><strong>${escapeHTML(m.name)}</strong><small>${escapeHTML(m.type)} · ${m.date}</small></div>
      <button class="delete-btn" data-meal-delete="${m.id}">DELETE</button>
    </div>`).join(""):`<p class="muted">No meals recorded yet.</p>`);
}

$("saveMeal")?.addEventListener("click",()=>{
  const name=$("mealName").value.trim();
  if(!name) return toast("Enter a meal description.");
  data.meals.unshift({
    id:uid(),type:$("mealType").value,name,date:today()
  });
  $("mealName").value="";
  save();renderFood();renderAchievements();toast("Meal recorded");
});

$("mealHistory")?.addEventListener("click",event=>{
  const btn=event.target.closest("[data-meal-delete]");
  if(!btn) return;
  data.meals=data.meals.filter(x=>x.id!==btn.dataset.mealDelete);
  save();renderFood();renderAchievements();
});

/* ==========================================
   HYDRATION
========================================== */

function renderWater(){
  const count=todayWater();
  setText("waterCount",count);
  const fill=$("waterFill");
  if(fill) fill.style.height=Math.min(100,count*10)+"%";

  setHTML("waterHistory",Object.entries(data.water)
    .sort((a,b)=>b[0].localeCompare(a[0])).slice(0,10)
    .map(([date,value])=>`
      <div class="record-item"><span>${date}</span><b>${value} glasses</b></div>
    `).join("")||`<p class="muted">Your hydration history will appear here.</p>`);
}

$("waterAdd")?.addEventListener("click",()=>{
  data.water[today()]=todayWater()+1;
  save();renderWater();renderDashboard();renderAchievements();
  toast("Water intake recorded");
});

$("waterRemove")?.addEventListener("click",()=>{
  data.water[today()]=Math.max(0,todayWater()-1);
  save();renderWater();renderDashboard();renderAchievements();
});

/* ==========================================
   SLEEP JOURNAL
========================================== */

function renderSleep(){
  setHTML("sleepHistory",data.sleep.length?data.sleep.map(s=>`
    <div class="record-item">
      <div><strong>☾ ${s.hours} hours</strong><small>${s.date} · ${escapeHTML(s.time||"Time not entered")}</small></div>
      <button class="delete-btn" data-sleep-delete="${s.id}">DELETE</button>
    </div>`).join(""):`<p class="muted">No sleep records yet.</p>`);
}

$("saveSleep")?.addEventListener("click",()=>{
  const hours=Number($("sleepHours").value);
  const time=$("sleepTime").value;
  if(!Number.isFinite(hours)||hours<.5||hours>24) return toast("Enter a valid sleep duration.");

  data.sleep.unshift({id:uid(),hours,time,date:today()});
  $("sleepHours").value="";
  save();renderSleep();renderAchievements();toast("Sleep record saved");
});

$("sleepHistory")?.addEventListener("click",event=>{
  const btn=event.target.closest("[data-sleep-delete]");
  if(!btn) return;
  data.sleep=data.sleep.filter(x=>x.id!==btn.dataset.sleepDelete);
  save();renderSleep();renderAchievements();
});

/* ==========================================
   MINDFULNESS
========================================== */

const mindIdeas=[
  ["🌿","Nature pause","Take a quiet moment outdoors."],
  ["🎧","Mindful listening","Listen to a favourite calm song."],
  ["📖","Quiet reading","Spend a few minutes with a book."],
  ["🧘","Gentle stretching","Move comfortably without forcing."],
  ["☁️","Rest break","Pause and recharge."],
  ["✍️","Gratitude note","Write down something you appreciate."]
];

function renderMindfulness(){
  setHTML("mindCards",mindIdeas.map(x=>`
    <article class="exercise-card">
      <div class="exercise-icon">${x[0]}</div>
      <h3>${x[1]}</h3><p>${x[2]}</p>
    </article>`).join(""));
}

let breathInterval=null;
let breathStep=0;
let breathRemaining=4;

function stopBreathing(){
  clearInterval(breathInterval);
  breathInterval=null;
  breathStep=0;
  breathRemaining=4;
  setText("breathText","READY");
  $("breathOrb")?.classList.remove("breathing");
}

$("breathStart")?.addEventListener("click",()=>{
  if(breathInterval) return;
  const update=()=>{
    const phase=breathStep===0?"BREATHE IN":"BREATHE OUT";
    setText("breathText",`${phase} ${breathRemaining}`);
    $("breathOrb")?.classList.toggle("breathing",breathStep===0);
    breathRemaining--;
    if(breathRemaining<1){
      breathStep=(breathStep+1)%2;
      breathRemaining=4;
    }
  };
  update();
  breathInterval=setInterval(update,1000);
});

$("breathStop")?.addEventListener("click",stopBreathing);

/* ==========================================
   JOURNAL
========================================== */

function renderJournal(){
  setHTML("journalHistory",data.journal.length?data.journal.map(j=>`
    <article class="record-item journal-entry">
      <div><strong>${escapeHTML(j.mood)} · ${j.date}</strong>
      <small>${escapeHTML(j.text)}</small></div>
      <button class="delete-btn" data-journal-delete="${j.id}">DELETE</button>
    </article>`).join(""):`<p class="muted">Your journal entries will appear here.</p>`);
}

$("saveJournal")?.addEventListener("click",()=>{
  const text=$("journalText").value.trim();
  if(!text) return toast("Write something before saving.");
  if(text.length>3000) return toast("Keep each entry under 3,000 characters.");

  data.journal.unshift({
    id:uid(),mood:$("journalMood").value,text,date:today()
  });
  $("journalText").value="";
  save();renderJournal();renderAnalytics();renderAchievements();
  addNotice("Your journal entry was saved.");
  toast("Journal entry saved");
});

$("journalHistory")?.addEventListener("click",event=>{
  const btn=event.target.closest("[data-journal-delete]");
  if(!btn) return;
  data.journal=data.journal.filter(x=>x.id!==btn.dataset.journalDelete);
  save();renderJournal();renderAnalytics();renderAchievements();
});

/* ==========================================
   ANALYTICS AND CSV EXPORT
========================================== */

function renderAnalytics(){
  setText("analyticsWorkouts",data.workouts.length);
  setText("analyticsMinutes",totalMinutes());
  setText("analyticsSteps",data.activities.reduce((s,x)=>s+Number(x.steps||0),0).toLocaleString());
  setText("analyticsJournals",data.journal.length);

  renderChart("analyticsChart",Number($("analyticsRange")?.value||7));

  const counts={};
  [...data.workouts,...data.activities].forEach(x=>{
    const category=x.category||"Activity";
    counts[category]=(counts[category]||0)+1;
  });

  setHTML("categoryBreakdown",Object.keys(counts).length?
    Object.entries(counts).map(([name,count])=>`
      <div class="record-item"><span>${escapeHTML(name)}</span><b>${count} records</b></div>
    `).join(""):`<p class="muted">Your category data will appear here.</p>`);
}

$("analyticsRange")?.addEventListener("change",renderAnalytics);

function downloadFile(filename,content,type="application/json"){
  const blob=new Blob([content],{type});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  a.href=url;
  a.download=filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

$("downloadReport")?.addEventListener("click",()=>{
  const rows=[
    ["Date","Type","Name","Minutes","Steps"],
    ...data.workouts.map(x=>[x.date,"Workout",x.name,x.minutes,""]),
    ...data.activities.map(x=>[x.date,"Activity",x.name,x.minutes,x.steps])
  ];
  const csv=rows.map(row=>row.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\n");
  downloadFile("fittrack-activity-report.csv",csv,"text/csv");
});

/* ==========================================
   CALENDAR
========================================== */

function renderCalendar(){
  const year=data.calendarYear;
  const month=data.calendarMonth;
  const first=new Date(year,month,1).getDay();
  const count=new Date(year,month+1,0).getDate();

  setText("monthTitle",new Date(year,month,1).toLocaleDateString(undefined,{month:"long",year:"numeric"}));

  const recorded=new Set([
    ...data.workouts.map(x=>x.date),
    ...data.activities.map(x=>x.date),
    ...data.journal.map(x=>x.date)
  ]);

  let html=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]
    .map(d=>`<div class="calendar-weekday">${d}</div>`).join("");

  for(let i=0;i<first;i++) html+=`<div class="calendar-day empty"></div>`;

  for(let day=1;day<=count;day++){
    const key=`${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
    html+=`<button class="calendar-day ${key===today()?"today":""} ${recorded.has(key)?"has-record":""}" data-calendar-date="${key}">${day}${recorded.has(key)?"<i></i>":""}</button>`;
  }
  setHTML("calendarGrid",html);
}

$("monthPrev")?.addEventListener("click",()=>{
  data.calendarMonth--;
  if(data.calendarMonth<0){data.calendarMonth=11;data.calendarYear--;}
  save();renderCalendar();
});

$("monthNext")?.addEventListener("click",()=>{
  data.calendarMonth++;
  if(data.calendarMonth>11){data.calendarMonth=0;data.calendarYear++;}
  save();renderCalendar();
});

$("calendarGrid")?.addEventListener("click",event=>{
  const btn=event.target.closest("[data-calendar-date]");
  if(!btn) return;
  const key=btn.dataset.calendarDate;
  const count=[...data.workouts,...data.activities].filter(x=>x.date===key).length;
  const journalCount=data.journal.filter(x=>x.date===key).length;
  setText("calendarInfo",`${key}: ${count} activity/workout records and ${journalCount} journal entries.`);
});

/* ==========================================
   ACHIEVEMENTS
========================================== */

function renderAchievements(){
  const achievements=[
    ["🌱","First step","Record your first activity",data.activities.length+data.workouts.length>=1],
    ["◈","Training explorer","Log 5 sessions",data.workouts.length>=5],
    ["💧","Hydration logger","Record water intake",Object.values(data.water).some(x=>x>0)],
    ["✍️","Reflector","Write your first journal entry",data.journal.length>=1],
    ["🎯","Goal setter","Create your first goal",data.goals.length>=1],
    ["◇","Habit builder","Complete a daily habit",data.habits.some(x=>x.done)],
    ["📚","Food journaler","Record a meal",data.meals.length>=1],
    ["☾","Rest recorder","Record sleep",data.sleep.length>=1],
    ["⭐","Five sessions","Log 10 workouts",data.workouts.length>=10],
    ["🏆","Consistency","Record 20 activities or workouts",data.activities.length+data.workouts.length>=20]
  ];

  setHTML("achievementGrid",achievements.map(a=>`
    <article class="achievement-card ${a[3]?"unlocked":"locked"}">
      <div>${a[0]}</div><h3>${a[1]}</h3><p>${a[2]}</p>
      <span>${a[3]?"✓ UNLOCKED":"◇ LOCKED"}</span>
    </article>`).join(""));
}

/* ==========================================
   REMINDERS AND NOTIFICATIONS
========================================== */

function renderNotices(){
  setText("noticeCount",data.notices.filter(x=>!x.read).length);
  setHTML("reminderHistory",data.reminders.length?data.reminders.map(r=>`
    <div class="record-item">
      <div><strong>${escapeHTML(r.name)}</strong><small>${escapeHTML(r.when)}</small></div>
      <button class="delete-btn" data-reminder-delete="${r.id}">DELETE</button>
    </div>`).join(""):`<p class="muted">No reminders created.</p>`);
}

$("addReminder")?.addEventListener("click",()=>{
  const name=$("reminderName").value.trim();
  const when=$("reminderDate").value;
  if(!name||!when||new Date(when).getTime()<=Date.now()){
    return toast("Enter a reminder title and a future date/time.");
  }

  data.reminders.push({id:uid(),name,when,notified:false});
  $("reminderName").value="";
  $("reminderDate").value="";
  save();renderNotices();toast("Reminder created");
});

$("reminderHistory")?.addEventListener("click",event=>{
  const btn=event.target.closest("[data-reminder-delete]");
  if(!btn) return;
  data.reminders=data.reminders.filter(x=>x.id!==btn.dataset.reminderDelete);
  save();renderNotices();
});

$("enableNotifications")?.addEventListener("click",async()=>{
  if(!("Notification" in window)) return toast("Browser notifications are not supported.");
  const permission=await Notification.requestPermission();
  toast(permission==="granted"?"Browser notifications enabled":"Notification permission not granted");
});

function checkReminders(){
  if(!("Notification" in window)||Notification.permission!=="granted") return;
  const now=Date.now();
  let changed=false;

  data.reminders.forEach(r=>{
    if(!r.notified&&new Date(r.when).getTime()<=now){
      new Notification("FitTrack reminder",{body:r.name});
      r.notified=true;
      changed=true;
    }
  });
  if(changed) save();
}

$("bellBtn")?.addEventListener("click",()=>showPage("notifications"));

/* ==========================================
   PROFILE
========================================== */

function renderProfile(){
  if($("profileName")) $("profileName").value=data.profile.name||"";
  if($("profileEmail")) $("profileEmail").value=data.profile.email||"";
}

$("saveProfile")?.addEventListener("click",()=>{
  const name=$("profileName").value.trim();
  const email=$("profileEmail").value.trim();

  if(!name||name.length>40) return toast("Enter a name (up to 40 characters).");
  if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
    return toast("Enter a valid email address.");
  }

  data.profile={name,email};
  save();renderDashboard();toast("Profile updated");
});

/* ==========================================
   MODALS
========================================== */

function openModal(html){
  setHTML("modalBody",html);
  $("modalBackdrop")?.classList.add("show");
}

function closeModal(){
  $("modalBackdrop")?.classList.remove("show");
  setHTML("modalBody","");
}

$("closeModal")?.addEventListener("click",closeModal);

$("modalBackdrop")?.addEventListener("click",event=>{
  if(event.target===$("modalBackdrop")) closeModal();
});

document.addEventListener("keydown",event=>{
  if(event.key==="Escape") closeModal();
});

/* ==========================================
   GLOBAL PAGE SEARCH
========================================== */

const searchablePages=[
  ["Overview","dashboard"],
  ["Training Studio","training"],
  ["Exercise Library","library"],
  ["Activity Tracker","activity"],
  ["Goals","goals"],
  ["Daily Habits","habits"],
  ["Food Journal","nutrition"],
  ["Hydration","hydration"],
  ["Sleep Journal","sleep"],
  ["Mindfulness","mindfulness"],
  ["Journal","journal"],
  ["Analytics","analytics"],
  ["Calendar","calendar"],
  ["Achievements","achievements"],
  ["Reminders","notifications"],
  ["Profile","profile"],
  ["Settings","settings"]
];

$("globalSearch")?.addEventListener("input",()=>{
  const q=$("globalSearch").value.trim().toLowerCase();
  const results=searchablePages.filter(x=>x[0].toLowerCase().includes(q));
  const el=$("searchResults");

  if(!q){el.classList.remove("show");return;}

  el.innerHTML=results.length?results.map(x=>`
    <button class="search-result" data-search-page="${x[1]}">↗ ${x[0]}</button>
  `).join(""):`<p class="muted" style="padding:10px">No matching pages found.</p>`;
  el.classList.add("show");
});

$("globalSearch")?.addEventListener("keydown",event=>{
  if(event.key!=="Enter") return;
  const q=$("globalSearch").value.trim().toLowerCase();
  const found=searchablePages.find(x=>x[0].toLowerCase().includes(q));
  if(found){
    showPage(found[1]);
    $("searchResults").classList.remove("show");
    $("globalSearch").value="";
  }
});

$("searchResults")?.addEventListener("click",event=>{
  const btn=event.target.closest("[data-search-page]");
  if(!btn) return;
  showPage(btn.dataset.searchPage);
  $("searchResults").classList.remove("show");
  $("globalSearch").value="";
});

/* ==========================================
   BACKUP AND RESTORE
========================================== */

function backup(){
  downloadFile(
    "fittrack-ultra-backup-"+today()+".json",
    JSON.stringify(data,null,2)
  );
  toast("Backup downloaded");
}

$("backupData")?.addEventListener("click",backup);
$("restoreData")?.addEventListener("click",()=>$("backupFile").click());

$("backupFile")?.addEventListener("change",async event=>{
  const file=event.target.files[0];
  if(!file) return;

  try{
    const restored=JSON.parse(await file.text());
    if(!restored||typeof restored!=="object"||
      !Array.isArray(restored.workouts)||
      !Array.isArray(restored.activities)||
      !restored.profile){
      throw new Error("Invalid backup");
    }

    if(!confirm("Restore this backup? Current browser data will be replaced.")) return;

    data={
      ...structuredClone(defaults),
      ...restored,
      profile:{...defaults.profile,...restored.profile}
    };
    save();refresh();showPage("dashboard");
    toast("Backup restored successfully");
  }catch(error){
    toast("That backup file could not be restored.");
  }finally{
    event.target.value="";
  }
});

$("resetApp")?.addEventListener("click",()=>{
  if(!confirm("Reset all FitTrack data in this browser? Download a backup first if needed.")) return;
  if(!confirm("This cannot be undone. Continue?")) return;

  localStorage.removeItem("fittrackUltra2026");
  data=structuredClone(defaults);
  refresh();showPage("dashboard");
  toast("Application data reset");
});

/* ==========================================
   PAGE RENDERING
========================================== */

function renderPage(page){
  switch(page){
    case "dashboard":renderDashboard();break;
    case "training":renderCategories();renderTrainingHistory();break;
    case "library":renderExercises();break;
    case "activity":renderActivity();break;
    case "goals":renderGoals();break;
    case "habits":renderHabits();break;
    case "nutrition":renderFood();break;
    case "hydration":renderWater();break;
    case "sleep":renderSleep();break;
    case "mindfulness":renderMindfulness();break;
    case "journal":renderJournal();break;
    case "analytics":renderAnalytics();break;
    case "calendar":renderCalendar();break;
    case "achievements":renderAchievements();break;
    case "notifications":renderNotices();break;
    case "profile":renderProfile();break;
    case "settings":applyTheme();break;
    case "premium":break;
  }
}

function refresh(){
  renderDashboard();
  renderCategories();
  renderTrainingHistory();
  renderExercises();
  renderActivity();
  renderGoals();
  renderHabits();
  renderFood();
  renderWater();
  renderSleep();
  renderMindfulness();
  renderJournal();
  renderAnalytics();
  renderCalendar();
  renderAchievements();
  renderNotices();
  renderProfile();
  applyTheme();
}

/* ==========================================
   START APPLICATION
========================================== */

refresh();

const requestedPage=location.hash.replace("#","");
showPage(
  $(requestedPage)?.classList.contains("page")
    ?requestedPage
    :"dashboard"
);

displayStopwatch();
setInterval(checkReminders,30000);

console.log("FitTrack Ultra 2026 loaded successfully.");

/* PREMIUM PREVIEW — no payments or personal data collected */
$("premiumNotify")?.addEventListener("click",()=>{
  setText("premiumMessage","Thanks for your interest! Premium is still being developed. No details were collected.");
  toast("Premium preview noted — no payment taken.");
});
