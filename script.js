
const TIME_ZONE = "Africa/Nairobi";

const schedule = [
    {
        name: "Overnight Rest",
        start: 0,
        end: 480,
        description: "Rest before your scheduled workday.",
        type: "rest"
    },
    {
        name: "Session 1",
        start: 480,
        end: 600,
        description: "First scheduled work session.",
        type: "work"
    },
    {
        name: "Morning Break",
        start: 600,
        end: 630,
        description: "Take a short morning break.",
        type: "break"
    },
    {
        name: "Session 2",
        start: 630,
        end: 750,
        description: "Second scheduled work session.",
        type: "work"
    },
    {
        name: "Lunch Break",
        start: 750,
        end: 810,
        description: "Lunch and personal rest.",
        type: "break"
    },
    {
        name: "Session 3",
        start: 810,
        end: 930,
        description: "Third scheduled work session.",
        type: "work"
    },
    {
        name: "Afternoon Break",
        start: 930,
        end: 960,
        description: "Take an afternoon break.",
        type: "break"
    },
    {
        name: "Session 4",
        start: 960,
        end: 1020,
        description: "Fourth scheduled work session.",
        type: "work"
    },
    {
        name: "Personal Time",
        start: 1020,
        end: 1260,
        description: "Personal activities and dinner.",
        type: "personal"
    },
    {
        name: "Session 5",
        start: 1260,
        end: 1440,
        description: "Final scheduled work session.",
        type: "work"
    }
];

const boundaries = [
    480, 600, 630, 750, 810,
    930, 960, 1020, 1260
];

const clockElement = document.getElementById("live-clock");
const dateElement = document.getElementById("live-date");

const activityElement = document.getElementById("activity-name");
const descriptionElement =
    document.getElementById("activity-description");

const statusElement = document.getElementById("activity-status");
const nextElement = document.getElementById("next-activity");
const countdownElement = document.getElementById("countdown");

const progressElement = document.getElementById("progress-percent");
const progressFill = document.getElementById("progress-fill");
const progressText = document.getElementById("progress-text");

const scheduleBody = document.getElementById("schedule-body");

const alertButton = document.getElementById("enable-alerts");
const alertStatus = document.getElementById("alert-status");

let soundEnabled = false;
let audioContext = null;
let lastAlertKey = "";

// Convert minutes into readable 12-hour time.
function formatTime(minutes) {
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;

    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;

    return `${displayHour}:${String(minute).padStart(2, "0")} ${period}`;
}

// Get actual Kenya date and time.
function getKenyaTime() {
    const now = new Date();

    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: TIME_ZONE,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        weekday: "long",
        hourCycle: "h23"
    }).formatToParts(now);

    const result = {};

    parts.forEach(part => {
        result[part.type] = part.value;
    });

    return {
        hour: Number(result.hour),
        minute: Number(result.minute),
        second: Number(result.second),
        year: result.year,
        month: result.month,
        day: result.day,
        weekday: result.weekday
    };
}

// Build timetable automatically.
function buildSchedule() {
    scheduleBody.innerHTML = "";

    schedule.forEach((item, index) => {
        const row = document.createElement("tr");

        row.id = `schedule-row-${index}`;

        const duration = item.end - item.start;
        const hours = Math.floor(duration / 60);
        const minutes = duration % 60;

        const durationText =
            hours > 0
                ? `${hours}h ${minutes > 0 ? minutes + "m" : ""}`
                : `${minutes}m`;

        row.innerHTML = `
            <td>${item.name}</td>
            <td>${formatTime(item.start)}</td>
            <td>${formatTime(item.end === 1440 ? 1440 : item.end)}</td>
            <td>${durationText}</td>
        `;

        scheduleBody.appendChild(row);
    });
}

// Find current scheduled activity.
function getCurrentActivity(currentMinutes) {
    return schedule.find(item =>
        currentMinutes >= item.start &&
        currentMinutes < item.end
    );
}

// Calculate completed scheduled work time.
function calculateProgress(currentMinutes, currentSeconds) {
    let completedMinutes = 0;

    schedule.forEach(item => {
        if (item.type !== "work") return;

        const elapsed = Math.max(
            0,
            Math.min(
                currentMinutes - item.start +
                currentSeconds / 60,
                item.end - item.start
            )
        );

        completedMinutes += elapsed;
    });

    const totalTarget = 600;
    const percentage = Math.min(
        100,
        (completedMinutes / totalTarget) * 100
    );

    const wholeMinutes = Math.floor(completedMinutes);
    const hours = Math.floor(wholeMinutes / 60);
    const minutes = wholeMinutes % 60;

    progressElement.textContent =
        `${Math.floor(percentage)}%`;

    progressFill.style.width = `${percentage}%`;

    progressText.textContent =
        `${hours}h ${minutes}m completed out of 10h`;
}

// Format countdown.
function formatCountdown(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [
        String(hours).padStart(2, "0"),
        String(minutes).padStart(2, "0"),
        String(seconds).padStart(2, "0")
    ].join(":");
}

// Sound alert.
function playAlert() {
    if (!soundEnabled || !audioContext) return;

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.frequency.value = 880;
    gain.gain.value = 0.15;

    oscillator.start();

    oscillator.stop(audioContext.currentTime + 0.35);
}

// Enable sound and browser notifications.
alertButton.addEventListener("click", async () => {
    try {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (AudioContextClass) {
            audioContext = new AudioContextClass();
            await audioContext.resume();
            soundEnabled = true;
            playAlert();
        }

        let message = soundEnabled
            ? "Sound alerts enabled."
            : "Sound is unavailable in this browser.";

        if ("Notification" in window) {
            if (Notification.permission === "default") {
                await Notification.requestPermission();
            }

            if (Notification.permission === "granted") {
                message += " Browser notifications enabled.";
            } else {
                message += " Browser notifications not permitted.";
            }
        }

        alertStatus.textContent = message;
        alertButton.textContent = "Alerts Configured";

    } catch (error) {
        alertStatus.textContent =
            "Could not enable alerts. Check browser permissions.";
    }
});

// Notify at schedule transitions.
function checkBoundaryAlerts(time) {
    if (time.second !== 0) return;

    const currentMinutes = time.hour * 60 + time.minute;

    if (!boundaries.includes(currentMinutes)) return;

    const key =
        `${time.year}-${time.month}-${time.day}-${currentMinutes}`;

    if (key === lastAlertKey) return;

    lastAlertKey = key;

    const activity = getCurrentActivity(currentMinutes);

    const message = activity
        ? `${activity.name} has started. ${activity.description}`
        : "Your schedule has changed.";

    playAlert();

    if (
        "Notification" in window &&
        Notification.permission === "granted"
    ) {
        new Notification("EZRA WORKFLOW", {
            body: message
        });
    }
}

// Main dashboard update.
function updateDashboard() {
    const time = getKenyaTime();

    const currentMinutes = time.hour * 60 + time.minute;

    const currentSeconds =
        currentMinutes * 60 + time.second;

    // Live clock.
    clockElement.textContent = [
        String(time.hour).padStart(2, "0"),
        String(time.minute).padStart(2, "0"),
        String(time.second).padStart(2, "0")
    ].join(":");

    dateElement.textContent =
        `${time.weekday}, ${time.day}/${time.month}/${time.year}`;

    // Current activity.
    const activity = getCurrentActivity(currentMinutes);

    activityElement.textContent = activity.name;
    descriptionElement.textContent = activity.description;

    statusElement.textContent = activity.type.toUpperCase();

// Highlight completed, current and upcoming activities.
const activityIndex = schedule.indexOf(activity);

schedule.forEach((item, index) => {
    const row = document.getElementById(`schedule-row-${index}`);

    if (!row) return;

    const isCompleted = item.end <= currentMinutes &&
        !(item.name === "Session 5" && currentMinutes < 480);

    row.classList.toggle("completed-row", isCompleted);
    row.classList.toggle("active-row", index === activityIndex);
});
    // Find next activity.
    const nextBoundary = activity.end;

    const nextActivity = schedule.find(
        item => item.start === nextBoundary
    );

    nextElement.textContent = nextActivity
        ? nextActivity.name
        : "New day";

    // Countdown.
    const remainingSeconds =
        nextBoundary * 60 - currentSeconds;

    countdownElement.textContent =
        formatCountdown(Math.max(0, remainingSeconds));

    // Daily progress.
    calculateProgress(currentMinutes, time.second);

    // Automatic transition alerts.
    checkBoundaryAlerts(time);
}

// Start dashboard.
buildSchedule();
updateDashboard();

setInterval(updateDashboard, 1000);

