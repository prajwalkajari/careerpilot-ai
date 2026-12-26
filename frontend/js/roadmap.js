
// ================================================
// CAREERPILOT AI - PERSONALIZED ROADMAP
// COMPLETE FRONTEND INTEGRATION
// ================================================

const API_BASE_URL = window.location.origin;
const token = sessionStorage.getItem("careerpilot_token");

const roadmapMessage = document.getElementById("roadmapMessage");
const roadmapContent = document.getElementById("roadmapContent");
const roadmapWeeks = document.getElementById("roadmapWeeks");
const generateButton = document.getElementById("generateRoadmapButton");

let currentRoadmap = null;
let certificateRequestInProgress = false;
let certificateIssued = false;


// ================================================
// AUTHENTICATION
// ================================================

if (!token) {
    window.location.replace("login.html");
}

function logoutUser() {
    sessionStorage.removeItem("careerpilot_token");
    sessionStorage.removeItem("careerpilot_user");
    window.location.replace("login.html");
}

function getInitials(name) {
    if (!name) return "ST";

    return name.trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part[0].toUpperCase())
        .join("");
}

const savedUser = sessionStorage.getItem("careerpilot_user");

if (savedUser) {
    try {
        const user = JSON.parse(savedUser);
        const avatar = document.getElementById("userAvatar");

        if (avatar) {
            avatar.textContent = getInitials(user.full_name);
        }
    } catch (error) {
        console.error("Unable to read saved user:", error);
    }
}


// ================================================
// SECURITY AND API HELPERS
// ================================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function showMessage(message, type = "info") {
    if (!roadmapMessage) return;

    roadmapMessage.textContent = message;
    roadmapMessage.className = `roadmap-message ${type}`;
    roadmapMessage.hidden = false;
}

function clearMessage() {
    if (!roadmapMessage) return;

    roadmapMessage.textContent = "";
    roadmapMessage.hidden = true;
}

async function apiRequest(url, options = {}) {

    const response = await fetch(url, {
        ...options,
        headers: {
            "Accept": "application/json",

            ...(options.body ? {
                "Content-Type": "application/json"
            } : {}),

            "Authorization": `Bearer ${sessionStorage.getItem("careerpilot_token") || ""}`,

            ...(options.headers || {})
        }
    });

    if (response.status === 401) {
        logoutUser();

        throw new Error(
            "Your session has expired. Please log in again."
        );
    }

    let data = {};

    try {
        data = await response.json();
    } catch (error) {
        if (response.ok) {
            throw new Error(
                "The server returned an invalid response."
            );
        }
    }

    if (!response.ok) {
        throw new Error(
            typeof data.detail === "string"
                ? data.detail
                : "Unable to complete your request. Please try again."
        );
    }

    return data;
}


// ================================================
// ROADMAP DATA HELPERS
// ================================================

function getRoadmapWeeks(data = currentRoadmap) {

    if (Array.isArray(data?.roadmap?.weeks)) {
        return data.roadmap.weeks;
    }

    if (Array.isArray(data?.weeks)) {
        return data.weeks;
    }

    return [];
}


// ================================================
// ROADMAP STATISTICS
// ================================================

function getRoadmapStats() {

    const weeks = getRoadmapWeeks();

    let total = 0;
    let completed = 0;

    weeks.forEach(week => {

        const tasks = Array.isArray(week.tasks)
            ? week.tasks
            : [];

        total += tasks.length;

        completed += tasks.filter(
            task => task.completed === true
        ).length;

    });

    if (total === 0 && currentRoadmap) {

        total = Number(
            currentRoadmap.total_tasks ??
            currentRoadmap.roadmap?.total_tasks ??
            0
        );

        completed = Number(
            currentRoadmap.completed_tasks ?? 0
        );
    }

    return {
        total,
        completed,
        remaining: Math.max(0, total - completed),

        percentage: total
            ? Math.round((completed / total) * 100)
            : 0
    };
}


// ================================================
// ACHIEVEMENT CENTER
// ================================================

function updateAchievements(percentage) {

    const achievements = document.querySelectorAll(
        ".achievement-card[data-milestone]"
    );

    achievements.forEach(card => {

        const milestone = Number(card.dataset.milestone);
        const unlocked = percentage >= milestone;

        card.classList.toggle("unlocked", unlocked);
        card.classList.toggle("locked", !unlocked);

        const status = card.querySelector(
            ".achievement-status"
        );

        if (status) {
            status.textContent = unlocked
                ? "✓ Unlocked"
                : "Locked";
        }

    });
}


// ================================================
// WEEKLY LEARNING ANALYTICS
// ================================================

function updateWeeklyAnalytics() {

    const weeklyList = document.getElementById(
        "analyticsWeeklyList"
    );

    if (!weeklyList) return;

    const weeks = getRoadmapWeeks();

    if (!weeks.length) {

        weeklyList.innerHTML = `
            <div class="analytics-empty-state">
                <h3>No performance data available</h3>
                <p>
                    Generate your learning roadmap
                    to track your progress.
                </p>
            </div>
        `;

        return;
    }

    const performance = weeks.map((week, index) => {

        const tasks = Array.isArray(week.tasks)
            ? week.tasks
            : [];

        const total = tasks.length;

        const completed = tasks.filter(
            task => task.completed === true
        ).length;

        return {
            week: week.week || index + 1,
            total,
            completed,

            percentage: total
                ? Math.round((completed / total) * 100)
                : 0
        };

    });

    const bestWeek = performance.reduce(
        (best, week) =>
            week.percentage > best.percentage
                ? week
                : best,
        performance[0]
    );

    const activeWeeks = performance.filter(
        week => week.completed > 0
    ).length;

    const totalWeeks = performance.length;

    const recentProgress = [...performance]
        .reverse()
        .find(week => week.completed > 0);

    weeklyList.innerHTML = `

        <div class="analytics-performance">

            <div class="analytics-highlight-grid">

                <div class="analytics-highlight best">
                    <div class="analytics-highlight-icon">🏆</div>

                    <div>
                        <span>Best Performance</span>
                        <h3>Week ${escapeHTML(bestWeek.week)}</h3>
                        <strong>${bestWeek.percentage}% completed</strong>
                    </div>
                </div>

                <div class="analytics-highlight active">
                    <div class="analytics-highlight-icon">📈</div>

                    <div>
                        <span>Weeks With Progress</span>
                        <h3>${activeWeeks} / ${totalWeeks}</h3>
                        <strong>Weeks started</strong>
                    </div>
                </div>

                <div class="analytics-highlight recent">
                    <div class="analytics-highlight-icon">🎯</div>

                    <div>
                        <span>Latest Week With Progress</span>

                        <h3>
                            ${
                                recentProgress
                                    ? `Week ${escapeHTML(recentProgress.week)}`
                                    : "Not started"
                            }
                        </h3>

                        <strong>
                            ${
                                recentProgress
                                    ? `${recentProgress.percentage}% completed`
                                    : "Start your first task"
                            }
                        </strong>
                    </div>
                </div>

            </div>

            <div class="analytics-chart-container">

                <div class="analytics-chart-heading">
                    <div>
                        <h3>Weekly Performance</h3>
                        <p>
                            Your task completion across
                            the learning journey
                        </p>
                    </div>

                    <span class="analytics-chart-label">
                        ${totalWeeks} Weeks
                    </span>
                </div>

                <div class="analytics-mini-chart">

                    ${performance.map(week => `

                        <div
                            class="analytics-chart-column"
                            title="Week ${escapeHTML(week.week)}: ${week.completed}/${week.total} tasks completed">

                            <div class="analytics-chart-value">
                                ${week.percentage}%
                            </div>

                            <div class="analytics-chart-bar-area">

                                <div
                                    class="analytics-chart-bar ${
                                        week.percentage === 100
                                            ? "complete"
                                            : ""
                                    }"
                                    style="height: ${Math.max(week.percentage, 3)}%">
                                </div>

                            </div>

                            <span class="analytics-chart-week">
                                W${escapeHTML(week.week)}
                            </span>

                        </div>

                    `).join("")}

                </div>

                <div class="analytics-chart-legend">

                    <span>
                        <i class="legend-dot completed-dot"></i>
                        Completed
                    </span>

                    <span>
                        <i class="legend-dot pending-dot"></i>
                        Pending / Not started
                    </span>

                </div>

            </div>

        </div>

    `;
}


// ================================================
// COMPLETION CERTIFICATE
// ================================================

async function updateCertificate(stats) {

    const certificateSection = document.getElementById(
        "certificateSection"
    );

    if (!certificateSection) return;

    const isComplete =
        stats.total > 0 &&
        stats.completed === stats.total;

    certificateSection.hidden = !isComplete;

    if (
        !isComplete ||
        certificateIssued ||
        certificateRequestInProgress
    ) {
        return;
    }

    certificateRequestInProgress = true;

    let statusElement = document.getElementById(
        "certificateStatus"
    );

    if (!statusElement) {

        statusElement = document.createElement("p");
        statusElement.id = "certificateStatus";
        statusElement.style.textAlign = "center";
        statusElement.style.margin = "15px 0";

        const certificateCard = certificateSection.querySelector(
            ".certificate-card"
        );

        certificateSection.insertBefore(
            statusElement,
            certificateCard
        );
    }

    statusElement.textContent =
        "Preparing your verified certificate...";

    try {

        const currentToken = sessionStorage.getItem(
            "careerpilot_token"
        );

        if (!currentToken) {
            throw new Error(
                "Please log in again to issue your certificate."
            );
        }

        const response = await fetch(
            `${API_BASE_URL}/api/certificates/issue`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${currentToken}`,
                    "Accept": "application/json"
                }
            }
        );

        let data = {};

        try {
            data = await response.json();
        } catch (error) {
            throw new Error(
                "The server returned an invalid certificate response."
            );
        }

        if (response.status === 401) {
            logoutUser();
            throw new Error("Your session has expired.");
        }

        if (!response.ok) {
            throw new Error(
                data.detail ||
                "Unable to issue your certificate."
            );
        }

        if (!data.certificate_id) {
            throw new Error(
                "Certificate ID was not returned by the server."
            );
        }

        const studentName = document.getElementById(
            "certificateStudentName"
        );

        const career = document.getElementById(
            "certificateCareer"
        );

        const certificateId = document.getElementById(
            "certificateId"
        );

        const certificateDate = document.getElementById(
            "certificateDate"
        );

        if (
            !studentName ||
            !career ||
            !certificateId ||
            !certificateDate
        ) {
            throw new Error(
                "One or more certificate elements are missing from roadmap.html."
            );
        }

        studentName.textContent =
            data.student_name || "CareerPilot Student";

        career.textContent =
            data.target_career || "Career Professional";

        certificateId.textContent =
            data.certificate_id;

        const issuedDate = data.issued_at
            ? new Date(data.issued_at)
            : new Date();

        certificateDate.textContent =
            issuedDate.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });

        const verificationUrl =
            `${window.location.origin}/verify-certificate.html?id=${encodeURIComponent(data.certificate_id)}`;

        const qrContainer = document.getElementById(
            "certificateQr"
        );

        if (!qrContainer) {
            throw new Error(
                "QR code container was not found in roadmap.html."
            );
        }

        if (typeof QRCode === "undefined") {
            throw new Error(
                "QR code library did not load. Check your internet connection."
            );
        }

        qrContainer.innerHTML = "";

        new QRCode(qrContainer, {
            text: verificationUrl,
            width: 108,
            height: 108,
            colorDark: "#111827",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });

        statusElement.textContent =
            "Your verified CareerPilot AI certificate is ready!";

        statusElement.style.color = "#16a34a";

        certificateIssued = true;

        console.log(
            "Certificate issued successfully:",
            data
        );

    } catch (error) {

        console.error("Certificate error:", error);

        statusElement.textContent = error.message;
        statusElement.style.color = "#dc2626";

    } finally {

        certificateRequestInProgress = false;

    }
}




// ================================================
// DOWNLOAD CERTIFICATE AS PDF - EDGE FIX
// ================================================

document.getElementById("downloadCertificateButton")
?.addEventListener("click", () => {

    if (!certificateIssued) {
        alert("Please wait until your verified certificate is ready.");
        return;
    }

    const certificate = document.getElementById("certificateCard");

    if (!certificate) {
        alert("Certificate element not found.");
        return;
    }

    // Open popup immediately during the button click
    const printWindow = window.open(
        "",
        "_blank",
        "width=1100,height=800"
    );

    if (!printWindow) {
        alert("Please allow pop-ups for CareerPilot AI in Microsoft Edge.");
        return;
    }

    // Clone only the certificate
    const clone = certificate.cloneNode(true);

    // Preserve QR code
    const originalQR = document.getElementById("certificateQr");
    const clonedQR = clone.querySelector("#certificateQr");

    if (originalQR && clonedQR) {

        const canvas = originalQR.querySelector("canvas");
        const image = originalQR.querySelector("img");

        let qrSource = "";

        if (canvas) {
            qrSource = canvas.toDataURL("image/png");
        } else if (image) {
            qrSource = image.src;
        }

        clonedQR.innerHTML = "";

        if (qrSource) {
            const qrImage = document.createElement("img");

            qrImage.src = qrSource;
            qrImage.alt = "Certificate verification QR code";
            qrImage.style.width = "100px";
            qrImage.style.height = "100px";

            clonedQR.appendChild(qrImage);
        }
    }

    // Copy stylesheet links
    const stylesheets = Array.from(
        document.querySelectorAll('link[rel="stylesheet"]')
    )
    .map(link => `<link rel="stylesheet" href="${link.href}">`)
    .join("");

    // Print-specific CSS
    const printStyles = `
        <style>

@page {
    size: A4 landscape;
    margin: 8mm;
}

html,
body {
    width: 100%;
    height: 100%;
    margin: 0 !important;
    padding: 0 !important;
}

body {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
}

#certificateCard {
    width: 100% !important;
    max-width: none !important;
    height: 190mm !important;
    margin: 0 auto !important;
    padding: 3mm !important;
    box-sizing: border-box !important;
    break-inside: avoid !important;
    page-break-inside: avoid !important;
    overflow: hidden !important;
    box-shadow: none !important;
}

#certificateCard .certificate-border {
    width: 100% !important;
    height: 100% !important;
    min-height: 0 !important;
    aspect-ratio: auto !important;
    box-sizing: border-box !important;
    padding: 7mm 10mm 5mm !important;
    break-inside: avoid !important;
    page-break-inside: avoid !important;
}

#certificateCard .certificate-content {
    padding: 5px 0 !important;
}

#certificateCard .certificate-content h2 {
    font-size: 34px !important;
}

#certificateCard .certificate-content h3 {
    font-size: 21px !important;
    margin-bottom: 10px !important;
}

#certificateCard .certificate-content > p {
    font-size: 12px !important;
    line-height: 1.4 !important;
    margin-bottom: 10px !important;
}

#certificateCard .certificate-footer {
    margin-top: 5px !important;
    padding-top: 8px !important;
}

#certificateCard .certificate-qr-section {
    margin-top: 4px !important;
    padding: 5px 0 !important;
}

#certificateCard .certificate-signature-row {
    padding: 3px 25px 5px !important;
}

#certificateCard .certificate-seal {
    width: 75px !important;
    height: 75px !important;
}

#certificateCard .certificate-bottom {
    padding-top: 8px !important;
}

@media print {
    body * {
        visibility: hidden;
    }

    #certificateCard,
    #certificateCard * {
        visibility: visible;
    }

    #certificateCard {
        position: absolute;
        top: 0;
        left: 0;
    }
}

        </style>
    `;

    // Write isolated certificate document
    printWindow.document.open();

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">

            <title>CareerPilot AI Certificate</title>

            ${stylesheets}
            ${printStyles}
        </head>

        <body>
            ${clone.outerHTML}
        </body>
        </html>
    `);

    printWindow.document.close();

    // Wait for resources, then open Edge print dialog
    const startPrinting = async () => {

        try {

            await Promise.all(
                Array.from(
                    printWindow.document.querySelectorAll(
                        'link[rel="stylesheet"]'
                    )
                ).map(link => {

                    if (link.sheet) {
                        return Promise.resolve();
                    }

                    return new Promise(resolve => {
                        link.onload = resolve;
                        link.onerror = resolve;
                        setTimeout(resolve, 5000);
                    });

                })
            );

            if (printWindow.document.fonts) {
                await printWindow.document.fonts.ready;
            }

            await Promise.all(
                Array.from(printWindow.document.images).map(img => {

                    if (img.complete) {
                        return Promise.resolve();
                    }

                    return new Promise(resolve => {
                        img.onload = resolve;
                        img.onerror = resolve;
                    });

                })
            );

            await new Promise(resolve => setTimeout(resolve, 500));

            printWindow.focus();
            printWindow.print();

        } catch (error) {

            console.error("Certificate printing error:", error);

            alert("Unable to open the print dialog. Please try again.");

        }

    };

    // Start after popup document has been written
    startPrinting();

});


// ================================================
// VERIFY CERTIFICATE BUTTON
// ================================================

document.getElementById(
    "verifyCertificateButton"
)?.addEventListener("click", () => {

    const certificateId = document
        .getElementById("certificateId")
        ?.textContent.trim();

    if (
        !certificateIssued ||
        !certificateId ||
        certificateId === "CPAI-000000"
    ) {
        alert(
            "Certificate ID not found. Please generate your certificate first."
        );
        return;
    }

    const verificationURL = new URL(
        "verify-certificate.html",
        window.location.href
    );

    verificationURL.searchParams.set(
        "id",
        certificateId
    );

    window.open(
        verificationURL.href,
        "_blank",
        "noopener,noreferrer"
    );

});


// ================================================
// UPDATE ALL ROADMAP ANALYTICS
// ================================================

function updateRoadmapAnalytics() {

    const stats = getRoadmapStats();

    updateAchievements(stats.percentage);

    updateWeeklyAnalytics();

    updateCertificate(stats);
}


// ================================================
// OVERALL ROADMAP PROGRESS
// ================================================

function updateProgress(data = {}) {

    const stats = getRoadmapStats();

    const completed = stats.total
        ? stats.completed
        : Number(data.completed_tasks) || 0;

    const total = stats.total
        ? stats.total
        : Number(data.total_tasks) || 0;

    const percentage = total
        ? Math.round((completed / total) * 100)
        : 0;

    const completedElement = document.getElementById(
        "completedTasks"
    );

    const totalElement = document.getElementById(
        "totalTasks"
    );

    const percentageElement = document.getElementById(
        "progressPercentage"
    );

    const progressFill = document.getElementById(
        "progressFill"
    );

    const description = document.getElementById(
        "progressDescription"
    );

    if (completedElement) {
        completedElement.textContent = completed;
    }

    if (totalElement) {
        totalElement.textContent = total;
    }

    if (percentageElement) {
        percentageElement.textContent =
            `${percentage.toFixed(1)}%`;
    }

    if (progressFill) {
        progressFill.style.width = `${percentage}%`;
    }

    if (description) {
        description.textContent =
            completed === total && total > 0
                ? "Congratulations! You have completed your entire roadmap."
                : `${Math.max(0, total - completed)} tasks remaining. Keep learning and stay consistent!`;
    }

    updateRoadmapAnalytics();

}


// ================================================
// VALIDATE RESOURCE URL
// ================================================

function safeResourceURL(value) {

    if (!value) return "";

    try {

        const url = new URL(
            value,
            window.location.origin
        );

        if (
            url.protocol === "https:" ||
            url.protocol === "http:"
        ) {
            return url.href;
        }

    } catch (error) {

        console.warn(
            "Invalid learning resource URL:",
            value
        );

    }

    return "";
}


// ================================================
// UPDATE INDIVIDUAL WEEK PROGRESS
// ================================================

function updateWeekProgress(weekElement) {

    if (!weekElement) return;

    const checkboxes = Array.from(
        weekElement.querySelectorAll(
            ".roadmap-task-checkbox"
        )
    );

    const total = checkboxes.length;

    const completed = checkboxes.filter(
        checkbox => checkbox.checked
    ).length;

    const percentage = total
        ? Math.round((completed / total) * 100)
        : 0;

    const count = weekElement.querySelector(
        ".week-task-count"
    );

    const percentageLabel = weekElement.querySelector(
        ".week-progress-percent"
    );

    const progressFill = weekElement.querySelector(
        ".week-progress-fill"
    );

    const progressWidget = weekElement.querySelector(
        ".week-progress-widget"
    );

    const progressTrack = weekElement.querySelector(
        ".week-progress-track"
    );

    if (count) {
        count.textContent =
            `${completed}/${total} completed`;
    }

    if (percentageLabel) {
        percentageLabel.textContent =
            `${percentage}%`;
    }

    if (progressFill) {
        progressFill.style.width =
            `${percentage}%`;
    }

    if (progressTrack) {
        progressTrack.setAttribute(
            "aria-label",
            `${percentage}% of this week completed`
        );

        progressTrack.setAttribute(
            "aria-valuenow",
            percentage
        );
    }

    if (progressWidget) {
        progressWidget.classList.toggle(
            "is-complete",
            total > 0 && percentage === 100
        );
    }

}


// ================================================
// RENDER COMPLETE ROADMAP
// ================================================

function renderRoadmap(data) {

    currentRoadmap = data;

    const roadmap = data.roadmap || {};

    const targetCareer = document.getElementById(
        "targetCareer"
    );

    const roadmapDuration = document.getElementById(
        "roadmapDuration"
    );

    const projectTitle = document.getElementById(
        "projectTitle"
    );

    if (targetCareer) {
        targetCareer.textContent =
            data.target_career ||
            roadmap.target_career ||
            "Your Career Goal";
    }

    if (roadmapDuration) {
        roadmapDuration.textContent =
            `${data.duration_days || roadmap.duration_days || 90} Days`;
    }

    if (projectTitle) {
        projectTitle.textContent =
            roadmap.project_title ||
            "Your Personalized Career Project";
    }

    const weeks = getRoadmapWeeks(data);

    if (!roadmapWeeks) {
        console.error("roadmapWeeks element not found.");
        return;
    }

    if (!weeks.length) {

        roadmapWeeks.innerHTML = `
            <div class="panel roadmap-empty">
                No weekly tasks were found.
            </div>
        `;

    } else {

        roadmapWeeks.innerHTML = weeks.map(
            (week, weekIndex) => {

                const tasks = Array.isArray(week.tasks)
                    ? week.tasks
                    : [];

                const completedInWeek = tasks.filter(
                    task => task.completed === true
                ).length;

                const weekPercentage = tasks.length
                    ? Math.round(
                        completedInWeek / tasks.length * 100
                    )
                    : 0;

                const weekNumber = week.week || weekIndex + 1;

                const estimatedHours =
                    Number(week.estimated_hours) ||
                    Number(roadmap.learning_hours_per_week) ||
                    0;

                return `

                    <article class="roadmap-week">

                        <button
                            class="roadmap-week-header"
                            type="button"
                            aria-expanded="false">

                            <span class="week-number">
                                ${String(weekNumber).padStart(2, "0")}
                            </span>

                            <span class="week-heading">
                                <h3>
                                    Week ${escapeHTML(weekNumber)}
                                </h3>

                                <p>
                                    ${escapeHTML(
                                        week.phase ||
                                        "Learning and Development"
                                    )}
                                </p>
                            </span>

                            <span class="week-task-count">
                                ${completedInWeek}/${tasks.length} completed
                            </span>

                            <span class="week-progress-widget ${
                                weekPercentage === 100 && tasks.length
                                    ? "is-complete"
                                    : ""
                            }">

                                <span class="week-progress-percent">
                                    ${weekPercentage}%
                                </span>

                                <span
                                    class="week-progress-track"
                                    role="progressbar"
                                    aria-valuenow="${weekPercentage}"
                                    aria-valuemin="0"
                                    aria-valuemax="100"
                                    aria-label="Weekly progress">

                                    <span
                                        class="week-progress-fill"
                                        style="width: ${weekPercentage}%">
                                    </span>

                                </span>

                            </span>

                            <span class="week-chevron">⌄</span>

                        </button>

                        <div class="roadmap-week-body">

                            <div class="week-learning-info">

                                <div class="week-goal">
                                    <span class="week-info-label">
                                        WEEKLY GOAL
                                    </span>

                                    <p>
                                        ${escapeHTML(
                                            week.goal ||
                                            "Continue developing your career skills."
                                        )}
                                    </p>
                                </div>

                                <div class="week-hours">
                                    <span class="week-info-label">
                                        LEARNING TIME
                                    </span>

                                    <strong>
                                        ${estimatedHours} hours
                                    </strong>
                                </div>

                                <div class="week-outcome">
                                    <span class="week-info-label">
                                        EXPECTED OUTCOME
                                    </span>

                                    <p>
                                        ${escapeHTML(
                                            week.weekly_outcome ||
                                            "Complete your weekly learning activities."
                                        )}
                                    </p>
                                </div>

                            </div>

                            ${
                                tasks.length

                                    ? tasks.map(
                                        (task, taskIndex) =>
                                            renderTask(
                                                task,
                                                weekNumber,
                                                taskIndex
                                            )
                                    ).join("")

                                    : `
                                        <p class="roadmap-empty">
                                            No tasks available.
                                        </p>
                                    `
                            }

                        </div>

                    </article>

                `;

            }
        ).join("");

        const firstWeek = roadmapWeeks.querySelector(
            ".roadmap-week"
        );

        if (firstWeek) {

            firstWeek.classList.add("open");

            firstWeek.querySelector(
                ".roadmap-week-header"
            ).setAttribute(
                "aria-expanded",
                "true"
            );

        }

    }

    if (roadmapContent) {
        roadmapContent.hidden = false;
    }

    if (roadmapMessage) {
        roadmapMessage.hidden = true;
    }

    if (generateButton) {
        generateButton.textContent =
            "↻ Regenerate Roadmap";
    }

    updateProgress(data);

}


// ================================================
// RENDER INDIVIDUAL TASK
// ================================================

function renderTask(task, weekNumber, taskIndex) {

    const taskId = task.task_id;

    const title =
        task.title || `Learning Task ${taskIndex + 1}`;

    const description =
        task.description || "";

    let resourceName =
        task.resource_name || "Open Learning Resource";

    let resourceURL =
        task.resource_url || "";

    if (
        task.resource &&
        typeof task.resource === "object"
    ) {
        resourceName =
            task.resource.name || "Learning Resource";

        resourceURL =
            task.resource.url || "";
    }

    const safeURL = safeResourceURL(resourceURL);

    const completed = Boolean(task.completed);

    const estimatedHours =
        Number(task.estimated_hours) || 0;

    const deliverable =
        task.deliverable || "";

    const hasValidTaskId =
        typeof taskId === "string" &&
        taskId.trim().length > 0;

    return `

        <div class="roadmap-task ${
            completed ? "completed" : ""
        }">

            <input
                class="roadmap-task-checkbox"
                type="checkbox"
                ${completed ? "checked" : ""}
                ${hasValidTaskId ? "" : "disabled"}

                ${
                    hasValidTaskId
                        ? `data-task-id="${escapeHTML(taskId)}"`
                        : ""
                }

                aria-label="Mark ${escapeHTML(title)} as completed">

            <div class="roadmap-task-content">

                <h4>
                    ${escapeHTML(title)}
                </h4>

                <p>
                    ${escapeHTML(description)}
                </p>

                ${
                    estimatedHours > 0
                        ? `
                            <span class="task-estimated-hours">
                                ◷ ${estimatedHours} hours
                            </span>
                        `
                        : ""
                }

                ${
                    deliverable
                        ? `
                            <div class="task-deliverable">
                                <strong>Expected result:</strong>
                                ${escapeHTML(deliverable)}
                            </div>
                        `
                        : ""
                }

                ${
                    safeURL
                        ? `
                            <a
                                class="roadmap-resource"
                                href="${escapeHTML(safeURL)}"
                                target="_blank"
                                rel="noopener noreferrer">
                                ↗ ${escapeHTML(resourceName)}
                            </a>
                        `
                        : `
                            <span class="roadmap-resource">
                                ${escapeHTML(resourceName)}
                            </span>
                        `
                }

            </div>

            <span class="roadmap-task-status">
                ${completed ? "Completed ✓" : "Pending"}
            </span>

        </div>

    `;
}


// ================================================
// LOAD SAVED ROADMAP
// ================================================

async function loadRoadmap() {

    if (!token) return;

    showMessage(
        "Loading your personalized learning roadmap..."
    );

    try {

        const data = await apiRequest(
            `${API_BASE_URL}/api/roadmap/`
        );

        renderRoadmap(data);

    } catch (error) {

        console.error(
            "Roadmap loading error:",
            error
        );

        if (
            error.message.toLowerCase().includes("no roadmap found")
        ) {

            if (roadmapContent) {
                roadmapContent.hidden = true;
            }

            showMessage(
                "You have not generated your learning roadmap yet. Click Generate My Roadmap to create it."
            );

        } else {

            showMessage(
                error.message,
                "error"
            );

        }

    }

}


// ================================================
// GENERATE / REGENERATE ROADMAP
// ================================================

generateButton?.addEventListener(
    "click",
    async () => {

        if (!token) return;

        if (
            currentRoadmap &&
            !window.confirm(
                "Regenerating will reset your existing task progress and invalidate your previous certificate. Continue?"
            )
        ) {
            return;
        }

        generateButton.disabled = true;

        generateButton.textContent =
            "Generating your roadmap...";

        showMessage(
            "Analyzing your career profile and creating your learning plan..."
        );

        try {

            const data = await apiRequest(
                `${API_BASE_URL}/api/roadmap/generate`,
                {
                    method: "POST"
                }
            );

            certificateIssued = false;

            const qrContainer = document.getElementById(
                "certificateQr"
            );

            if (qrContainer) {
                qrContainer.innerHTML = "";
            }

            const certificateStatus = document.getElementById(
                "certificateStatus"
            );

            if (certificateStatus) {
                certificateStatus.textContent = "";
            }

            const certificateId = document.getElementById(
                "certificateId"
            );

            if (certificateId) {
                certificateId.textContent = "CPAI-000000";
            }

            renderRoadmap(data);

            showMessage(
                "Your personalized roadmap has been generated successfully!",
                "success"
            );

        } catch (error) {

            console.error(
                "Roadmap generation error:",
                error
            );

            showMessage(
                error.message,
                "error"
            );

        } finally {

            generateButton.disabled = false;

            generateButton.textContent =
                currentRoadmap
                    ? "↻ Regenerate Roadmap"
                    : "✦ Generate My Roadmap";

        }

    }
);


// ================================================
// SAVE TASK COMPLETION
// ================================================

roadmapWeeks?.addEventListener(
    "change",
    async event => {

        const checkbox = event.target;

        if (
            !checkbox.classList.contains(
                "roadmap-task-checkbox"
            )
        ) {
            return;
        }

        const taskId = checkbox.dataset.taskId;
        const completed = checkbox.checked;

        const taskElement = checkbox.closest(
            ".roadmap-task"
        );

        const week = checkbox.closest(
            ".roadmap-week"
        );

        if (!taskId) {

            checkbox.checked = !completed;

            showMessage(
                "This task does not have a valid backend task ID. Please reload your roadmap.",
                "error"
            );

            return;
        }

        checkbox.disabled = true;

        try {

            const data = await apiRequest(

                `${API_BASE_URL}/api/roadmap/tasks/${encodeURIComponent(taskId)}`,

                {
                    method: "PATCH",

                    body: JSON.stringify({
                        completed: completed
                    })
                }

            );

            if (taskElement) {

                taskElement.classList.toggle(
                    "completed",
                    completed
                );

                const status = taskElement.querySelector(
                    ".roadmap-task-status"
                );

                if (status) {
                    status.textContent = completed
                        ? "Completed ✓"
                        : "Pending";
                }

            }

            if (currentRoadmap?.roadmap?.weeks) {

                for (
                    const currentWeek
                    of currentRoadmap.roadmap.weeks
                ) {

                    const currentTask = currentWeek.tasks?.find(
                        task => task.task_id === taskId
                    );

                    if (currentTask) {
                        currentTask.completed = completed;
                        break;
                    }

                }

            }

            updateProgress(data);

            updateWeekProgress(week);

            showMessage(
                "Task progress saved successfully!",
                "success"
            );

        } catch (error) {

            console.error(
                "Task update error:",
                error
            );

            checkbox.checked = !completed;

            updateWeekProgress(week);

            if (taskElement) {

                taskElement.classList.toggle(
                    "completed",
                    !completed
                );

                const status = taskElement.querySelector(
                    ".roadmap-task-status"
                );

                if (status) {
                    status.textContent = !completed
                        ? "Completed ✓"
                        : "Pending";
                }

            }

            showMessage(
                error.message,
                "error"
            );

        } finally {

            checkbox.disabled = false;

        }

    }
);


// ================================================
// EXPAND AND COLLAPSE WEEKS
// ================================================

roadmapWeeks?.addEventListener(
    "click",
    event => {

        const header = event.target.closest(
            ".roadmap-week-header"
        );

        if (!header) return;

        const week = header.closest(
            ".roadmap-week"
        );

        if (!week) return;

        const isOpen = week.classList.toggle("open");

        header.setAttribute(
            "aria-expanded",
            String(isOpen)
        );

    }
);


// ================================================
// MOBILE SIDEBAR
// ================================================

const sidebar = document.getElementById("sidebar");

const menuToggle = document.getElementById("menuToggle");

const sidebarOverlay = document.getElementById(
    "sidebarOverlay"
);

function closeSidebar() {

    sidebar?.classList.remove("open");

    sidebarOverlay?.classList.remove("show");

}

menuToggle?.addEventListener(
    "click",
    () => {

        sidebar?.classList.toggle("open");

        sidebarOverlay?.classList.toggle("show");

    }
);

sidebarOverlay?.addEventListener(
    "click",
    closeSidebar
);


// ================================================
// LOGOUT
// ================================================

document.getElementById("logoutButton")
    ?.addEventListener(
        "click",
        () => {

            if (
                window.confirm(
                    "Are you sure you want to logout?"
                )
            ) {
                logoutUser();
            }

        }
    );


// ================================================
// INITIALIZE ROADMAP
// ================================================

if (token) {
    loadRoadmap();
}
