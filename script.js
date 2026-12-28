
"use strict";

/* =========================================
   FITMIND APPLICATION
========================================= */

const $ = (id) => document.getElementById(id);

const STORAGE_KEY = "fitmindPremiumData";

const defaultData = {
  weights: [],
  workouts: [],
  meals: [],
  water: {},
  bmi: null,
  theme: "light"
};

let data = loadData();
let toastTimer;

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    return {
      ...defaultData,
      ...(saved || {}),
      weights: Array.isArray(saved?.weights) ? saved.weights : [],
      workouts: Array.isArray(saved?.workouts) ? saved.workouts : [],
      meals: Array.isArray(saved?.meals) ? saved.meals : [],
      water: saved?.water && typeof saved.water === "object" ? saved.water : {}
    };
  } catch {
    return { ...defaultData };
  }
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Could not save FitMind data:", error);
    showToast("ذخیره اطلاعات انجام نشد.");
  }
}

function todayKey() {
  const d = new Date();

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function todayItems(items) {
  return items.filter(item => item.date === todayKey());
}

function faNumber(number) {
  return Number(number).toLocaleString("fa-IR");
}

function dateText(date) {
  return new Date(date + "T12:00:00").toLocaleDateString("fa-IR");
}

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function showToast(message) {
  const toast = $("toast");

  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

function safeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

/* =========================================
   NAVIGATION
========================================= */

const pageNames = {
  dashboard: "داشبورد",
  body: "وضعیت بدن",
  workout: "تمرین‌ها",
  nutrition: "تغذیه",
  water: "آب و عادت‌ها",
  reports: "گزارش پیشرفت"
};

function showPage(name) {
  if (!pageNames[name]) return;

  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const targetPage = $("page-" + name);

  if (!targetPage) return;

  targetPage.classList.add("active");

  document.querySelectorAll(".nav-link[data-page]").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });

  $("pageTitle").textContent = pageNames[name];
  $("sidebar").classList.remove("open");

  if (name === "reports") renderReports();
  if (name === "body") renderWeights();
  if (name === "workout") renderWorkouts();
  if (name === "nutrition") renderMeals();
  if (name === "water") renderWater();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", event => {
    if (button.tagName === "A") event.preventDefault();

    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

$("mobileMenu").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

document.addEventListener("click", event => {
  if (
    window.innerWidth <= 760 &&
    $("sidebar").classList.contains("open") &&
    !$("sidebar").contains(event.target) &&
    !$("mobileMenu").contains(event.target)
  ) {
    $("sidebar").classList.remove("open");
  }
});

/* =========================================
   THEME
========================================= */

function applyTheme() {
  document.body.classList.toggle("dark", data.theme === "dark");

  $("themeToggle").innerHTML =
    data.theme === "dark"
      ? "<span>☀</span> تم روشن"
      : "<span>◐</span> تم تاریک";
}

$("themeToggle").addEventListener("click", () => {
  data.theme = data.theme === "dark" ? "light" : "dark";

  saveData();
  applyTheme();
});

/* =========================================
   BMI CALCULATOR
========================================= */

function bmiStatus(bmi) {
  if (bmi < 18.5) {
    return [
      "کمبود وزن",
      "شاخص BMI تو پایین‌تر از محدوده مرجع بزرگسالان است."
    ];
  }

  if (bmi < 25) {
    return [
      "محدوده طبیعی",
      "شاخص BMI تو در محدوده مرجع بزرگسالان قرار دارد."
    ];
  }

  if (bmi < 30) {
    return [
      "اضافه وزن",
      "شاخص BMI تو بالاتر از محدوده مرجع بزرگسالان است."
    ];
  }

  return [
    "چاقی",
    "شاخص BMI تو در محدوده چاقی قرار می‌گیرد."
  ];
}

$("bmiForm").addEventListener("submit", event => {
  event.preventDefault();

  const weight = Number($("weight").value);
  const height = Number($("height").value) / 100;

  if (
    !Number.isFinite(weight) ||
    !Number.isFinite(height) ||
    weight <= 0 ||
    height <= 0 ||
    height > 2.6 ||
    weight > 500
  ) {
    showToast("لطفاً قد و وزن معتبر وارد کن.");
    return;
  }

  const bmi = weight / (height * height);
  const [status, message] = bmiStatus(bmi);

  data.bmi = {
    value: Number(bmi.toFixed(1)),
    status,
    weight,
    height: Number((height * 100).toFixed(1)),
    date: todayKey()
  };

  saveData();

  $("bmiValue").textContent = faNumber(bmi.toFixed(1));
  $("bmiStatus").textContent = status;
  $("bmiMessage").textContent = message;

  if (!$("weightLog").value) {
    $("weightLog").value = weight;
  }

  addWeight(weight, false);

  updateDashboard();

  showToast("محاسبه BMI انجام شد.");
});

/* =========================================
   WEIGHT LOG
========================================= */

$("weightForm").addEventListener("submit", event => {
  event.preventDefault();

  const weight = Number($("weightLog").value);

  if (!Number.isFinite(weight) || weight <= 0 || weight > 500) {
    showToast("وزن واردشده معتبر نیست.");
    return;
  }

  addWeight(weight, true);
  $("weightLog").value = "";
});

function addWeight(weight, notify = true) {
  data.weights.push({
    id: createId(),
    value: weight,
    date: todayKey()
  });

  data.weights = data.weights.slice(-30);

  saveData();
  renderWeights();
  updateDashboard();

  if (notify) {
    showToast("وزن با موفقیت ثبت شد.");
  }
}

function renderWeights() {
  const list = $("weightHistory");

  if (!data.weights.length) {
    list.innerHTML = '<p class="empty-state">هنوز وزنی ثبت نکردی.</p>';
    return;
  }

  list.innerHTML = [...data.weights].reverse().map(item => `
    <div class="history-row">
      <div>
        <b>${faNumber(item.value)} کیلوگرم</b>
        <small>${dateText(item.date)}</small>
      </div>
      <button class="delete-btn" data-delete-weight="${safeText(item.id)}">حذف</button>
    </div>
  `).join("");

  list.querySelectorAll("[data-delete-weight]").forEach(button => {
    button.addEventListener("click", () => {
      data.weights = data.weights.filter(
        item => item.id !== button.dataset.deleteWeight
      );

      saveData();
      renderWeights();
      updateDashboard();
      renderReports();

      showToast("اندازه‌گیری حذف شد.");
    });
  });
}

/* =========================================
   WORKOUTS
========================================= */

$("workoutForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("workoutName").value;
  const duration = Number($("workoutDuration").value);
  const note = $("workoutNote").value.trim();

  if (
    !name ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    duration > 600
  ) {
    showToast("اطلاعات تمرین را بررسی کن.");
    return;
  }

  data.workouts.push({
    id: createId(),
    name,
    duration,
    note,
    date: todayKey()
  });

  saveData();

  $("workoutForm").reset();

  renderWorkouts();
  updateDashboard();
  renderReports();

  showToast("تمرین ثبت شد. آفرین!");
});

function renderWorkouts() {
  const list = $("workoutHistory");

  $("workoutTotal").textContent = faNumber(data.workouts.length);

  $("workoutMinutes").textContent = faNumber(
    data.workouts.reduce((sum, item) => sum + item.duration, 0)
  );

  if (!data.workouts.length) {
    list.innerHTML = '<p class="empty-state">هنوز تمرینی ثبت نکردی.</p>';
    return;
  }

  list.innerHTML = [...data.workouts].reverse().map(item => `
    <div class="history-row">
      <div>
        <b>${safeText(item.name)}</b>
        <small>${dateText(item.date)} · ${faNumber(item.duration)} دقیقه</small>
        ${item.note ? `<small>${safeText(item.note)}</small>` : ""}
      </div>
      <button class="delete-btn" data-delete-workout="${safeText(item.id)}">حذف</button>
    </div>
  `).join("");

  list.querySelectorAll("[data-delete-workout]").forEach(button => {
    button.addEventListener("click", () => {
      data.workouts = data.workouts.filter(
        item => item.id !== button.dataset.deleteWorkout
      );

      saveData();

      renderWorkouts();
      updateDashboard();
      renderReports();

      showToast("تمرین حذف شد.");
    });
  });
}

/* =========================================
   NUTRITION
========================================= */

$("mealForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("mealName").value.trim();
  const type = $("mealType").value;
  const calories = Number($("mealCalories").value);

  if (
    !name ||
    !Number.isFinite(calories) ||
    calories < 0 ||
    calories > 10000
  ) {
    showToast("اطلاعات وعده غذایی معتبر نیست.");
    return;
  }

  data.meals.push({
    id: createId(),
    name,
    type,
    calories,
    date: todayKey()
  });

  saveData();

  $("mealForm").reset();

  renderMeals();
  updateDashboard();
  renderReports();

  showToast("وعده غذایی ثبت شد.");
});

function renderMeals() {
  const list = $("mealHistory");
  const meals = todayItems(data.meals);

  $("calorieTotal").textContent = faNumber(
    meals.reduce((sum, item) => sum + item.calories, 0)
  );

  $("mealTotal").textContent = faNumber(meals.length);

  if (!meals.length) {
    list.innerHTML = '<p class="empty-state">هنوز وعده‌ای ثبت نکردی.</p>';
    return;
  }

  list.innerHTML = [...meals].reverse().map(item => `
    <div class="history-row">
      <div>
        <b>${safeText(item.name)}</b>
        <small>${safeText(item.type)} · ${faNumber(item.calories)} کیلوکالری</small>
      </div>
      <button class="delete-btn" data-delete-meal="${safeText(item.id)}">حذف</button>
    </div>
  `).join("");

  list.querySelectorAll("[data-delete-meal]").forEach(button => {
    button.addEventListener("click", () => {
      data.meals = data.meals.filter(
        item => item.id !== button.dataset.deleteMeal
      );

      saveData();

      renderMeals();
      updateDashboard();
      renderReports();

      showToast("وعده غذایی حذف شد.");
    });
  });
}

$("clearMeals").addEventListener("click", () => {
  if (!todayItems(data.meals).length) {
    showToast("وعده‌ای برای پاک کردن وجود ندارد.");
    return;
  }

  if (!confirm("همه وعده‌های امروز پاک شوند؟")) return;

  data.meals = data.meals.filter(
    item => item.date !== todayKey()
  );

  saveData();

  renderMeals();
  updateDashboard();
  renderReports();

  showToast("وعده‌های امروز پاک شدند.");
});

/* =========================================
   WATER TRACKER
========================================= */

function waterCount() {
  return Number(data.water[todayKey()] || 0);
}

function setWater(value) {
  data.water[todayKey()] = Math.max(0, Math.min(30, value));

  saveData();

  renderWater();
  updateDashboard();
  renderReports();
}

$("addWater").addEventListener("click", () => {
  if (waterCount() >= 30) {
    showToast("حداکثر مقدار قابل ثبت ۳۰ لیوان است.");
    return;
  }

  setWater(waterCount() + 1);
  showToast("یک لیوان آب ثبت شد.");
});

$("removeWater").addEventListener("click", () => {
  if (waterCount() <= 0) {
    showToast("مقدار آب نمی‌تواند کمتر از صفر باشد.");
    return;
  }

  setWater(waterCount() - 1);
  showToast("یک لیوان از ثبت امروز کم شد.");
});

function renderWater() {
  const count = waterCount();
  const percent = Math.min(100, Math.round(count / 8 * 100));

  $("waterPercent").textContent = faNumber(percent) + "٪";
  $("waterCount").textContent = `${faNumber(count)} از ۸ لیوان`;

  $("waterCircle").style.background =
    `conic-gradient(var(--teal) ${percent}%, #e8edf2 ${percent}%)`;

  const entries = Object.entries(data.water)
    .sort((a, b) => b[0].localeCompare(a[0]));

  $("waterHistory").innerHTML = entries.length
    ? entries.map(([date, value]) => `
        <div class="history-row">
          <div>
            <b>${dateText(date)}</b>
            <small>مصرف آب روزانه</small>
          </div>
          <b>${faNumber(value)} لیوان</b>
        </div>
      `).join("")
    : '<p class="empty-state">هنوز مصرف آبی ثبت نشده.</p>';
}

/* =========================================
   DASHBOARD
========================================= */

function updateDashboard() {
  $("dashBMI").textContent = data.bmi
    ? faNumber(data.bmi.value)
    : "—";

  $("dashBMIStatus").textContent = data.bmi
    ? data.bmi.status
    : "هنوز ثبت نشده";

  const latestWeight = data.weights[data.weights.length - 1];

  $("dashWeight").textContent = latestWeight
    ? faNumber(latestWeight.value)
    : "—";

  $("dashWorkouts").textContent = faNumber(
    todayItems(data.workouts).length
  );

  const count = waterCount();
  const percent = Math.min(100, Math.round(count / 8 * 100));

  $("dashWater").textContent = faNumber(count);
  $("dashWaterPercent").textContent = faNumber(percent) + "٪";
  $("dashWaterText").textContent = `${faNumber(count)} از ۸ لیوان`;

  $("dashWaterCircle").style.background =
    `conic-gradient(var(--teal) ${percent}%, #e8edf2 ${percent}%)`;
}

/* =========================================
   REPORTS
========================================= */

function renderReports() {
  $("reportWeights").textContent = faNumber(data.weights.length);
  $("reportWorkouts").textContent = faNumber(data.workouts.length);
  $("reportMeals").textContent = faNumber(data.meals.length);

  $("reportWaterDays").textContent = faNumber(
    Object.keys(data.water).filter(date => data.water[date] > 0).length
  );

  renderWeightChart();

  const workoutMinutes = data.workouts.reduce(
    (sum, item) => sum + item.duration,
    0
  );

  const mealCalories = todayItems(data.meals).reduce(
    (sum, item) => sum + item.calories,
    0
  );

  $("reportSummary").innerHTML = `
    <p>• تاکنون ${faNumber(data.weights.length)} اندازه‌گیری وزن ثبت کرده‌ای.</p>
    <p>• ${faNumber(data.workouts.length)} جلسه تمرینی با مجموع ${faNumber(workoutMinutes)} دقیقه ثبت شده است.</p>
    <p>• امروز ${faNumber(todayItems(data.meals).length)} وعده غذایی با مجموع ${faNumber(mealCalories)} کیلوکالری ثبت کرده‌ای.</p>
    <p>• ${faNumber(Object.keys(data.water).length)} روز در بخش آب اطلاعات ثبت شده است.</p>
  `;
}

function renderWeightChart() {
  const area = $("weightChart");

  if (!data.weights.length) {
    area.innerHTML = '<p class="empty-state">برای نمایش نمودار، ابتدا وزن ثبت کن.</p>';
    return;
  }

  const items = data.weights.slice(-10);
  const values = items.map(item => item.value);

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);

  area.innerHTML = `
    <div class="chart-bars">
      ${items.map(item => {
        const height = 22 + ((item.value - min) / range) * 90;

        return `
          <div class="chart-column">
            <b>${faNumber(item.value)}</b>
            <i style="height:${height}px"></i>
            <small>${dateText(item.date)}</small>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

/* =========================================
   INITIALIZATION
========================================= */

function initialize() {
  $("todayLabel").textContent = new Date().toLocaleDateString("fa-IR", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });

  $("year").textContent = new Date().getFullYear();

  applyTheme();

  renderWeights();
  renderWorkouts();
  renderMeals();
  renderWater();
  renderReports();
  updateDashboard();

  if (data.bmi) {
    $("bmiValue").textContent = faNumber(data.bmi.value);
    $("bmiStatus").textContent = data.bmi.status;
    $("bmiMessage").textContent = bmiStatus(data.bmi.value)[1];

    if (data.bmi.weight) {
      $("weight").value = data.bmi.weight;
    }

    if (data.bmi.height) {
      $("height").value = data.bmi.height;
    }
  }
}

initialize();

/* =========================================
   PROGRESSIVE WEB APP
========================================= */

if ("serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(error => {
      console.error("Service Worker registration failed:", error);
    });
  });
}
