
// =====================================
// 1. محاسبه BMI
// =====================================

const weightInput = document.getElementById("weight");
const heightInput = document.getElementById("height");
const calculateButton = document.getElementById("calculate");

const resultBox = document.getElementById("result");
const bmiValue = document.getElementById("bmiValue");
const bmiStatus = document.getElementById("bmiStatus");
const bmiMessage = document.getElementById("bmiMessage");
const scaleMarker = document.getElementById("scaleMarker");

function calculateBMI() {
    const weight = Number(weightInput.value);
    const height = Number(heightInput.value);

    if (!weight || !height || weight <= 0 || height <= 0) {
        return null;
    }

    const heightInMeters = height / 100;
    const bmi = weight / (heightInMeters * heightInMeters);

    return {
        weight,
        height,
        bmi: Number(bmi.toFixed(1))
    };
}

function getBMIStatus(bmi) {
    if (bmi < 18.5) {
        return {
            status: "کمبود وزن",
            message: "BMI تو پایین‌تر از محدوده معمول بزرگسالان است."
        };
    }

    if (bmi < 25) {
        return {
            status: "محدوده طبیعی",
            message: "BMI تو در محدوده معمول بزرگسالان قرار دارد."
        };
    }

    if (bmi < 30) {
        return {
            status: "اضافه وزن",
            message: "BMI تو بالاتر از محدوده معمول بزرگسالان است."
        };
    }

    return {
        status: "چاقی",
        message: "BMI تو در محدوده چاقی بزرگسالان قرار دارد."
    };
}

function updateMarker(bmi) {
    if (!scaleMarker) return;

    const position = Math.max(0, Math.min(100, (bmi / 40) * 100));
    scaleMarker.style.right = position + "%";
}

calculateButton.addEventListener("click", () => {
    const data = calculateBMI();

    if (!data) {
        alert("لطفاً قد و وزن معتبر وارد کن.");
        return;
    }

    const status = getBMIStatus(data.bmi);

    bmiValue.textContent = data.bmi;
    bmiStatus.textContent = status.status;
    bmiMessage.textContent = status.message;

    resultBox.style.display = "block";

    updateMarker(data.bmi);

    saveHistory(data);
});

[weightInput, heightInput].forEach(input => {
    input.addEventListener("input", () => {
        resultBox.style.display = "none";
    });

    input.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            calculateButton.click();
        }
    });
});


// =====================================
// 2. حالت تاریک و روشن
// =====================================

const themeToggle = document.getElementById("themeToggle");

themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");

    const isDark = document.body.classList.contains("dark-mode");

    themeToggle.textContent = isDark ? "☀️" : "🌙";
});


// =====================================
// 3. تاریخچه محاسبات و نمودار
// =====================================

const historyList = document.getElementById("historyList");
const clearHistoryButton = document.getElementById("clearHistory");

let historyData = [];

try {
    historyData = JSON.parse(localStorage.getItem("bmiHistory")) || [];
} catch {
    historyData = [];
}

function saveHistory(data) {
    historyData.unshift({
        weight: data.weight,
        height: data.height,
        bmi: data.bmi,
        date: new Date().toLocaleDateString("fa-IR")
    });

    historyData = historyData.slice(0, 10);

    localStorage.setItem("bmiHistory", JSON.stringify(historyData));

    renderHistory();
}

// ساخت نمودار تغییرات BMI

function createBMIChart() {
    if (historyData.length < 2) {
        return `
            <div class="history-chart" style="
                padding:20px;
                margin-bottom:20px;
                border-radius:18px;
                background:var(--background);
                text-align:center;
            ">
                <h3>📈 نمودار تغییرات BMI</h3>
                <p style="color:var(--muted);margin-top:10px">
                    برای نمایش نمودار، حداقل دو محاسبه BMI ثبت کن.
                </p>
            </div>
        `;
    }

    const data = [...historyData].reverse();

    const values = data.map(item => Number(item.bmi));

    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);

    const range = Math.max(maxValue - minValue, 2);

    const lowerLimit = minValue - range * 0.3;
    const upperLimit = maxValue + range * 0.3;

    const width = 600;
    const height = 230;

    const left = 45;
    const right = 575;
    const top = 25;
    const bottom = 175;

    const points = data.map((item, index) => {
        const x = data.length === 1
            ? (left + right) / 2
            : left + (index / (data.length - 1)) * (right - left);

        const y = bottom -
            ((Number(item.bmi) - lowerLimit) /
            (upperLimit - lowerLimit)) * (bottom - top);

        return {
            x,
            y,
            bmi: item.bmi,
            date: item.date
        };
    });

    const linePoints = points
        .map(point => `${point.x},${point.y}`)
        .join(" ");

    const circles = points.map(point => `
        <circle
            cx="${point.x}"
            cy="${point.y}"
            r="6"
            fill="#5267ed"
            stroke="white"
            stroke-width="3"
        />
        <text
            x="${point.x}"
            y="${point.y - 14}"
            text-anchor="middle"
            font-size="12"
            font-weight="bold"
            fill="var(--text)"
        >${point.bmi}</text>
    `).join("");

    const dateLabels = points.map((point, index) => {
        if (
            index !== 0 &&
            index !== points.length - 1 &&
            points.length > 5 &&
            index % 2 !== 0
        ) {
            return "";
        }

        return `
            <text
                x="${point.x}"
                y="205"
                text-anchor="middle"
                font-size="10"
                fill="var(--muted)"
            >${point.date}</text>
        `;
    }).join("");

    return `
        <div class="history-chart" style="
            padding:20px;
            margin-bottom:22px;
            border-radius:20px;
            background:var(--background);
            border:1px solid var(--border);
            overflow:hidden;
        ">

            <h3 style="margin-bottom:5px">
                📈 روند تغییرات BMI
            </h3>

            <p style="
                color:var(--muted);
                font-size:13px;
                margin-bottom:15px;
            ">
                تغییرات شاخص توده بدنی در محاسبات قبلی
            </p>

            <div style="width:100%;overflow-x:auto">
                <svg
                    viewBox="0 0 ${width} ${height}"
                    style="width:100%;min-width:300px;display:block"
                    role="img"
                    aria-label="نمودار تغییرات BMI"
                >

                    <line
                        x1="${left}"
                        y1="${top}"
                        x2="${left}"
                        y2="${bottom}"
                        stroke="var(--border)"
                        stroke-width="1"
                    />

                    <line
                        x1="${left}"
                        y1="${bottom}"
                        x2="${right}"
                        y2="${bottom}"
                        stroke="var(--border)"
                        stroke-width="1"
                    />

                    <polyline
                        points="${linePoints}"
                        fill="none"
                        stroke="#5267ed"
                        stroke-width="4"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    />

                    ${circles}
                    ${dateLabels}

                </svg>
            </div>

            <div style="
                display:flex;
                justify-content:center;
                gap:20px;
                flex-wrap:wrap;
                margin-top:12px;
                font-size:13px;
                color:var(--muted);
            ">
                <span>🔵 BMI ثبت‌شده</span>
                <span>تعداد محاسبات: ${data.length}</span>
            </div>

        </div>
    `;
}

function renderHistory() {
    historyList.innerHTML = "";

    if (historyData.length === 0) {
        historyList.innerHTML = "<p>هنوز محاسبه‌ای ثبت نشده است.</p>";
        return;
    }

    historyList.innerHTML = createBMIChart();

    historyData.forEach(item => {
        const div = document.createElement("div");

        div.className = "history-item";

        div.textContent =
            `قد: ${item.height} | وزن: ${item.weight} | BMI: ${item.bmi} | ${item.date}`;

        historyList.appendChild(div);
    });
}

clearHistoryButton.addEventListener("click", () => {
    historyData = [];

    localStorage.removeItem("bmiHistory");

    renderHistory();
});

renderHistory();


// =====================================
// 4. پرسش‌نامه
// =====================================

const startQuestionnaire = document.getElementById("startQuestionnaire");
const questionnaire = document.getElementById("questionnaire");

const questionNumber = document.getElementById("questionNumber");
const progressPercent = document.getElementById("progressPercent");
const progressFill = document.getElementById("progressFill");
const questionContent = document.getElementById("questionContent");

const previousQuestion = document.getElementById("previousQuestion");
const nextQuestion = document.getElementById("nextQuestion");

const questions = [
    {
        title: "چند سالته؟",
        options: ["زیر ۱۸ سال", "۱۸ تا ۲۰ سال", "۲۱ تا ۳۰ سال", "۳۱ تا ۴۰ سال", "بیشتر از ۴۰ سال"]
    },
    {
        title: "جنسیتت چیه؟",
        options: ["مرد", "زن"]
    },
    {
        title: "میزان فعالیت روزانه‌ات چقدره؟",
        options: ["کم و بیشتر نشسته", "متوسط", "زیاد و پرتحرک"]
    },
    {
        title: "هدف اصلیت چیه؟",
        options: ["افزایش وزن", "کاهش وزن", "حفظ وزن فعلی", "عضله‌سازی"]
    },
    {
        title: "چند روز در هفته ورزش می‌کنی؟",
        options: ["اصلاً ورزش نمی‌کنم", "۱ تا ۲ روز", "۳ تا ۴ روز", "۵ روز یا بیشتر"]
    },
    {
        title: "کیفیت خوابت چطوره؟",
        options: ["ضعیف", "متوسط", "خوب"]
    }
];

let currentQuestion = 0;
let answers = [];

startQuestionnaire.addEventListener("click", () => {
    questionnaire.style.display = "block";
    startQuestionnaire.style.display = "none";

    currentQuestion = 0;
    answers = [];

    nextQuestion.style.display = "inline-block";

    showQuestion();
});

function showQuestion() {
    const question = questions[currentQuestion];

    questionNumber.textContent =
        `سؤال ${currentQuestion + 1} از ${questions.length}`;

    const progress = ((currentQuestion + 1) / questions.length) * 100;

    progressPercent.textContent = Math.round(progress) + "%";
    progressFill.style.width = progress + "%";

    questionContent.innerHTML = `
        <h3>${question.title}</h3>

        <div class="question-options">
            ${question.options.map((option, index) => `
                <button
                    type="button"
                    class="question-option ${answers[currentQuestion] === option ? "selected" : ""}"
                    data-option="${index}">
                    ${option}
                </button>
            `).join("")}
        </div>
    `;

    document.querySelectorAll(".question-option").forEach(button => {
        button.addEventListener("click", () => {
            const index = Number(button.dataset.option);

            answers[currentQuestion] = question.options[index];

            document.querySelectorAll(".question-option").forEach(item => {
                item.classList.remove("selected");
            });

            button.classList.add("selected");
        });
    });

    previousQuestion.style.display =
        currentQuestion === 0 ? "none" : "inline-block";

    nextQuestion.textContent =
        currentQuestion === questions.length - 1
            ? "مشاهده تحلیل"
            : "سؤال بعدی";
}

nextQuestion.addEventListener("click", () => {
    if (!answers[currentQuestion]) {
        alert("لطفاً یکی از گزینه‌ها را انتخاب کن.");
        return;
    }

    if (currentQuestion < questions.length - 1) {
        currentQuestion++;
        showQuestion();
    } else {
        showAnalysis();
    }
});

previousQuestion.addEventListener("click", () => {
    if (currentQuestion > 0) {
        currentQuestion--;
        showQuestion();
    }
});


// =====================================
// 5. تحلیل و نمودار BMI
// =====================================

function showAnalysis() {
    const age = answers[0];
    const gender = answers[1];
    const activity = answers[2];
    const goal = answers[3];
    const exercise = answers[4];
    const sleep = answers[5];

    const bmiData = calculateBMI();

    let analysis = [];
    let workout = [];
    let nutrition = [];

    let bmiStatus = "نامشخص";
    let bmiDescription = "برای تحلیل BMI قد و وزن وارد کن.";

    if (bmiData) {
        if (age === "زیر ۱۸ سال" || age === "۱۸ تا ۲۰ سال") {
            bmiStatus = "نیازمند بررسی سنی";

            bmiDescription =
                "برای تفسیر دقیق BMI در سنین زیر ۲۰ سال باید سن دقیق و جنسیت در نمودارهای رشد بررسی شود.";
        } else {
            const status = getBMIStatus(bmiData.bmi);

            bmiStatus = status.status;
            bmiDescription = status.message;
        }
    }

    if (goal === "عضله‌سازی" || goal === "افزایش وزن") {
        workout.push("تمرین مقاومتی برای گروه‌های عضلانی مختلف");
        workout.push("شروع با ۲ تا ۳ جلسه تمرین در هفته");
        workout.push("افزایش تدریجی سختی تمرین‌ها");
    } else if (goal === "کاهش وزن") {
        workout.push("پیاده‌روی منظم");
        workout.push("تمرین مقاومتی در کنار فعالیت هوازی");
        workout.push("افزایش تدریجی فعالیت روزانه");
    } else {
        workout.push("ترکیبی از تمرین قدرتی و هوازی");
        workout.push("حفظ فعالیت بدنی منظم");
    }

    if (exercise === "اصلاً ورزش نمی‌کنم") {
        workout.push("با جلسات کوتاه و سبک شروع کن.");
    }

    if (activity === "کم و بیشتر نشسته") {
        workout.push("در طول روز پیاده‌روی و وقفه‌های حرکتی داشته باش.");
    }

    if (goal === "افزایش وزن" || goal === "عضله‌سازی") {
        nutrition.push("وعده‌های غذایی منظم داشته باش.");
        nutrition.push("منابع پروتئین مانند تخم‌مرغ، لبنیات و حبوبات مصرف کن.");
        nutrition.push("غذای کافی و متنوع مصرف کن.");
    } else if (goal === "کاهش وزن") {
        nutrition.push("مصرف سبزیجات و مواد غذایی پرفیبر را افزایش بده.");
        nutrition.push("نوشیدنی‌های شیرین را محدود کن.");
        nutrition.push("از رژیم‌های سخت و حذف وعده‌های غذایی پرهیز کن.");
    } else {
        nutrition.push("غذای متنوع و متعادل مصرف کن.");
        nutrition.push("میوه، سبزیجات و پروتئین کافی داشته باش.");
    }

    if (sleep === "ضعیف") {
        analysis.push("بهتر است روی منظم کردن ساعت خواب تمرکز کنی.");
    } else if (sleep === "متوسط") {
        analysis.push("سعی کن کیفیت و نظم خوابت را بهتر کنی.");
    } else {
        analysis.push("خواب خوب به حفظ انرژی و ریکاوری بدنت کمک می‌کند.");
    }

    let chartHTML = "";

    if (bmiData) {
        const marker = Math.max(
            0,
            Math.min(100, (bmiData.bmi / 40) * 100)
        );

        chartHTML = `
            <div class="bmi-chart">

                <h3>📊 نمودار شاخص توده بدنی</h3>

                <div class="bmi-chart-number">
                    ${bmiData.bmi}
                </div>

                <div class="bmi-chart-bar">

                    <div class="bmi-segment under"></div>
                    <div class="bmi-segment normal"></div>
                    <div class="bmi-segment overweight"></div>
                    <div class="bmi-segment obese"></div>

                    <div class="bmi-chart-marker"
                         style="right:${marker}%"></div>

                </div>

                <div class="bmi-chart-labels">
                    <span>کمبود وزن</span>
                    <span>طبیعی</span>
                    <span>اضافه وزن</span>
                    <span>چاقی</span>
                </div>

                <p>${bmiDescription}</p>

            </div>
        `;
    }

    questionContent.innerHTML = `
        <div class="analysis-result">

            <h2>✨ گزارش تحلیل تو</h2>

            <div class="analysis-card">

                <h3>📋 اطلاعات بدنی</h3>

                <p>سن: ${age}</p>
                <p>جنسیت: ${gender}</p>
                <p>قد: ${bmiData ? bmiData.height + " سانتی‌متر" : "ثبت نشده"}</p>
                <p>وزن: ${bmiData ? bmiData.weight + " کیلوگرم" : "ثبت نشده"}</p>
                <p>وضعیت BMI: ${bmiStatus}</p>

            </div>

            ${chartHTML}

            <div class="analysis-card">

                <h3>🏋️ پیشنهاد تمرینی</h3>

                ${workout.map(item => `<p>✓ ${item}</p>`).join("")}

            </div>

            <div class="analysis-card">

                <h3>🥗 پیشنهاد تغذیه‌ای</h3>

                ${nutrition.map(item => `<p>✓ ${item}</p>`).join("")}

            </div>

            <div class="analysis-card">

                <h3>💤 سبک زندگی</h3>

                ${analysis.map(item => `<p>${item}</p>`).join("")}

                <p>فعالیت روزانه: ${activity}</p>
                <p>ورزش هفتگی: ${exercise}</p>
                <p>کیفیت خواب: ${sleep}</p>

            </div>

            <p class="analysis-note">
                این گزارش آموزشی و عمومی است و جایگزین ارزیابی تخصصی پزشکی یا تغذیه نیست.
            </p>

            <button type="button" id="restartQuestionnaire">
                شروع دوباره پرسش‌نامه
            </button>

        </div>
    `;

    questionNumber.textContent = "تحلیل نهایی";
    progressPercent.textContent = "۱۰۰٪";
    progressFill.style.width = "100%";

    previousQuestion.style.display = "none";
    nextQuestion.style.display = "none";

    document.getElementById("restartQuestionnaire")
        .addEventListener("click", restartQuestionnaire);
}


// =====================================
// 6. شروع دوباره پرسش‌نامه
// =====================================

function restartQuestionnaire() {
    currentQuestion = 0;
    answers = [];

    nextQuestion.style.display = "inline-block";

    showQuestion();
}


// =====================================
// 7. فعال‌سازی PWA و Service Worker
// =====================================

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {

        navigator.serviceWorker.register("./sw.js")
            .then(registration => {
                console.log(
                    "FitMind Service Worker فعال شد:",
                    registration.scope
                );
            })
            .catch(error => {
                console.error(
                    "خطا در فعال‌سازی Service Worker:",
                    error
                );
            });

    });
}
