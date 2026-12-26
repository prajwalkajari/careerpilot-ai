
// ================================================
// CAREERPILOT AI - PREMIUM STUDENT DASHBOARD
// Live API + Career DNA + Analytics + Roadmap
// ================================================


// 1. CONFIGURATION
const API_BASE_URL = window.location.origin;
const token = sessionStorage.getItem("careerpilot_token");


// 2. AUTHENTICATION CHECK
if (!token) {
    window.location.replace("login.html");
}


// 3. DASHBOARD ELEMENTS
const studentName = document.getElementById("studentName");
const profileName = document.getElementById("profileName");
const profileEmail = document.getElementById("profileEmail");

const userAvatar = document.getElementById("userAvatar");
const profileAvatar = document.getElementById("profileAvatar");

const recommendationContainer = document.getElementById(
    "careerRecommendations"
);

const recommendationStatus = document.getElementById(
    "recommendationStatus"
);

const refreshButton = document.getElementById(
    "refreshRecommendations"
);

const skillGapContent = document.getElementById(
    "skillGapContent"
);


// 4. CHART VARIABLES
let careerMatchChartInstance = null;
let skillGapChartInstance = null;
let roadmapProgressChartInstance = null;

let chartLibraryPromise = null;

const chartColors = [
    "#a78bfa",
    "#60a5fa",
    "#34d399",
    "#fb923c",
    "#f472b6",
    "#22d3ee",
    "#818cf8"
];


// 5. STUDENT INITIALS
function getInitials(name) {
    if (!name) return "ST";

    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part[0].toUpperCase())
        .join("");
}


// 6. HTML SECURITY
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// 7. SAFE ARRAY FORMATTER
function formatArray(items) {
    if (!Array.isArray(items) || items.length === 0) {
        return "Not specified";
    }

    return items.map(item => escapeHTML(item)).join(", ");
}


// 8. LOGOUT
function logoutUser() {
    sessionStorage.removeItem("careerpilot_token");
    sessionStorage.removeItem("careerpilot_user");

    window.location.replace("login.html");
}


// 9. API RESPONSE HANDLING
async function handleAPIResponse(response) {

    if (response.status === 401 || response.status === 403) {
        logoutUser();

        throw new Error(
            "Your session has expired. Please log in again."
        );
    }

    if (!response.ok) {
        let message = "Something went wrong. Please try again.";

        try {
            const data = await response.json();

            if (typeof data.detail === "string") {
                message = data.detail;
            }
        } catch (error) {
            console.error("API error response:", error);
        }

        throw new Error(message);
    }

    return response.json();
}


// ================================================
// 10. DASHBOARD ANALYTICS SECTION
// ================================================

function createAnalyticsSection() {

    if (document.getElementById("dashboardAnalytics")) {
        return;
    }

    const analytics = document.createElement("section");

    analytics.id = "dashboardAnalytics";
    analytics.className = "content-section";

    analytics.innerHTML = `
        <div class="section-title-row">
            <div>
                <span class="section-tag">PERFORMANCE INSIGHTS</span>
                <h2>Your Career Analytics</h2>
                <p>Visual insights generated from your Career DNA and roadmap.</p>
            </div>
        </div>

        <div class="analytics-grid">

            <article class="analytics-card analytics-wide">

                <div class="analytics-heading">
                    <div>
                        <span class="analytics-label">CAREER MATCHING</span>
                        <h3>Career Compatibility Scores</h3>
                    </div>

                    <div class="analytics-icon purple">✦</div>
                </div>

                <div class="chart-container">
                    <canvas id="careerMatchChart"></canvas>

                    <div id="careerMatchEmpty" class="analytics-empty">
                        <div>
                            <span>✦</span>
                            Complete your Career DNA assessment to view career matches.
                        </div>
                    </div>
                </div>

            </article>

            <article class="analytics-card">

                <div class="analytics-heading">
                    <div>
                        <span class="analytics-label">SKILL ANALYSIS</span>
                        <h3>Your Skill Distribution</h3>
                    </div>

                    <div class="analytics-icon green">◈</div>
                </div>

                <div class="chart-container doughnut-container">
                    <canvas id="skillGapChart"></canvas>

                    <div id="skillGapEmpty" class="analytics-empty">
                        <div>
                            <span>◈</span>
                            Skill analysis will appear after your assessment.
                        </div>
                    </div>
                </div>

                <div class="chart-legend">
                    <div class="legend-item">
                        <span class="legend-dot" style="background:#34d399"></span>
                        Matched Skills
                    </div>

                    <div class="legend-item">
                        <span class="legend-dot" style="background:#fb923c"></span>
                        Skills to Improve
                    </div>
                </div>

            </article>

            <article class="analytics-card">

                <div class="analytics-heading">
                    <div>
                        <span class="analytics-label">LEARNING PROGRESS</span>
                        <h3>Roadmap Completion</h3>
                    </div>

                    <div class="analytics-icon orange">◷</div>
                </div>

                <div class="chart-container doughnut-container">
                    <canvas id="roadmapProgressChart"></canvas>

                    <div id="roadmapProgressEmpty" class="analytics-empty">
                        <div>
                            <span>◷</span>
                            Generate a roadmap to track your progress.
                        </div>
                    </div>
                </div>

                <div class="chart-center-info">
                    <strong id="roadmapChartPercentage">0%</strong>
                    <span>Completed</span>
                </div>

                <div class="chart-legend">
                    <div class="legend-item">
                        <span class="legend-dot" style="background:#a78bfa"></span>
                        Completed
                    </div>

                    <div class="legend-item">
                        <span class="legend-dot" style="background:#303954"></span>
                        Remaining
                    </div>
                </div>

            </article>

        </div>
    `;

    const anchor = skillGapContent?.closest(".content-section");

    if (anchor) {
        anchor.insertAdjacentElement("afterend", analytics);
    } else {
        const main = document.querySelector(".main-content");

        if (main) {
            main.appendChild(analytics);
        }
    }
}


// ================================================
// 11. LOAD CHART.JS
// ================================================

function loadChartLibrary() {

    if (window.Chart) {
        return Promise.resolve(true);
    }

    if (chartLibraryPromise) {
        return chartLibraryPromise;
    }

    chartLibraryPromise = new Promise(resolve => {

        const script = document.createElement("script");

        script.src =
            "https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js";

        script.onload = () => resolve(true);

        script.onerror = () => {
            console.error("Unable to load Chart.js.");
            resolve(false);
        };

        document.head.appendChild(script);

    });

    return chartLibraryPromise;
}


function setChartEmpty(id, isEmpty) {

    const element = document.getElementById(id);

    if (element) {
        element.style.display = isEmpty ? "grid" : "none";
    }
}


function destroyChart(chart) {

    if (chart) {
        chart.destroy();
    }
}


// ================================================
// 12. CAREER COMPATIBILITY CHART
// ================================================

async function updateCareerMatchChart(recommendations) {

    const loaded = await loadChartLibrary();

    if (!loaded || !document.getElementById("careerMatchChart")) {
        return;
    }

    if (!Array.isArray(recommendations) || !recommendations.length) {

        destroyChart(careerMatchChartInstance);
        careerMatchChartInstance = null;

        setChartEmpty("careerMatchEmpty", true);

        return;
    }

    const labels = recommendations.map(
        career => career.career || "Career"
    );

    const scores = recommendations.map(career =>
        Math.max(
            0,
            Math.min(100, Number(career.compatibility_score) || 0)
        )
    );

    setChartEmpty("careerMatchEmpty", false);

    destroyChart(careerMatchChartInstance);

    careerMatchChartInstance = new Chart(
        document.getElementById("careerMatchChart"),
        {
            type: "bar",

            data: {
                labels,

                datasets: [{
                    label: "Compatibility",
                    data: scores,

                    backgroundColor: labels.map(
                        (_, index) => chartColors[index % chartColors.length]
                    ),

                    borderRadius: 9,
                    borderSkipped: false,
                    maxBarThickness: 35
                }]
            },

            options: {
                indexAxis: "y",
                responsive: true,
                maintainAspectRatio: false,

                animation: {
                    duration: 1100,
                    easing: "easeOutQuart"
                },

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        backgroundColor: "#171e35",
                        titleColor: "#ffffff",
                        bodyColor: "#d6d9e8",
                        borderColor: "rgba(167,139,250,.4)",
                        borderWidth: 1,

                        callbacks: {
                            label: context =>
                                ` Compatibility: ${context.raw.toFixed(1)}%`
                        }
                    }
                },

                scales: {
                    x: {
                        beginAtZero: true,
                        max: 100,

                        grid: {
                            color: "rgba(255,255,255,.06)"
                        },

                        ticks: {
                            color: "#9ca8bf",
                            callback: value => `${value}%`
                        }
                    },

                    y: {
                        grid: {
                            display: false
                        },

                        ticks: {
                            color: "#d7d9e8",
                            font: {
                                size: 11
                            }
                        }
                    }
                }
            }
        }
    );
}


// ================================================
// 13. SKILL GAP CHART
// ================================================

async function updateSkillGapChart(career) {

    const loaded = await loadChartLibrary();

    if (!loaded || !document.getElementById("skillGapChart")) {
        return;
    }

    const matchedSkills = Array.isArray(career?.matched_skills)
        ? career.matched_skills
        : [];

    const missingSkills = Array.isArray(career?.missing_skills)
        ? career.missing_skills
        : [];

    const matched = matchedSkills.length;
    const missing = missingSkills.length;

    if (matched + missing === 0) {

        destroyChart(skillGapChartInstance);
        skillGapChartInstance = null;

        setChartEmpty("skillGapEmpty", true);

        return;
    }

    setChartEmpty("skillGapEmpty", false);

    destroyChart(skillGapChartInstance);

    skillGapChartInstance = new Chart(
        document.getElementById("skillGapChart"),
        {
            type: "doughnut",

            data: {
                labels: [
                    "Matched Skills",
                    "Skills to Improve"
                ],

                datasets: [{
                    data: [matched, missing],

                    backgroundColor: [
                        "#34d399",
                        "#fb923c"
                    ],

                    borderColor: "#151c30",
                    borderWidth: 5,
                    hoverOffset: 10
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "73%",

                animation: {
                    animateRotate: true,
                    duration: 1200
                },

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        backgroundColor: "#171e35",
                        titleColor: "#ffffff",
                        bodyColor: "#d6d9e8",
                        borderColor: "rgba(167,139,250,.4)",
                        borderWidth: 1,

                        callbacks: {
                            label: context =>
                                ` ${context.label}: ${context.raw}`
                        }
                    }
                }
            }
        }
    );
}


// ================================================
// 14. ROADMAP PROGRESS CHART
// ================================================

async function updateRoadmapProgressChart(completed, total) {

    const loaded = await loadChartLibrary();

    if (!loaded || !document.getElementById("roadmapProgressChart")) {
        return;
    }

    const safeTotal = Math.max(0, Number(total) || 0);

    const safeCompleted = Math.max(
        0,
        Math.min(Number(completed) || 0, safeTotal)
    );

    const remaining = safeTotal - safeCompleted;

    const percentage = safeTotal
        ? Math.round((safeCompleted / safeTotal) * 100)
        : 0;

    const percentageElement = document.getElementById(
        "roadmapChartPercentage"
    );

    if (percentageElement) {
        percentageElement.textContent = `${percentage}%`;
    }

    if (!safeTotal) {

        destroyChart(roadmapProgressChartInstance);
        roadmapProgressChartInstance = null;

        setChartEmpty("roadmapProgressEmpty", true);

        return;
    }

    setChartEmpty("roadmapProgressEmpty", false);

    destroyChart(roadmapProgressChartInstance);

    roadmapProgressChartInstance = new Chart(
        document.getElementById("roadmapProgressChart"),
        {
            type: "doughnut",

            data: {
                labels: ["Completed", "Remaining"],

                datasets: [{
                    data: [safeCompleted, remaining],

                    backgroundColor: [
                        "#a78bfa",
                        "#303954"
                    ],

                    borderColor: "#151c30",
                    borderWidth: 5,
                    hoverOffset: 9
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "76%",

                animation: {
                    duration: 1200
                },

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        backgroundColor: "#171e35",
                        titleColor: "#ffffff",
                        bodyColor: "#d6d9e8",
                        borderColor: "rgba(167,139,250,.4)",
                        borderWidth: 1
                    }
                }
            }
        }
    );
}


// ================================================
// 15. LOAD STUDENT PROFILE
// ================================================

async function loadStudentProfile() {

    if (!token) return;

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/auth/me`,
            {
                method: "GET",

                headers: {
                    "Accept": "application/json",
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const user = await handleAPIResponse(response);

        const name = user.full_name || user.name || "Student";

        if (studentName) {
            studentName.textContent = name;
        }

        if (profileName) {
            profileName.textContent = name;
        }

        if (profileEmail) {
            profileEmail.textContent = user.email || "Email unavailable";
        }

        const initials = getInitials(name);

        if (userAvatar) userAvatar.textContent = initials;
        if (profileAvatar) profileAvatar.textContent = initials;

        sessionStorage.setItem(
            "careerpilot_user",
            JSON.stringify(user)
        );

    } catch (error) {

        console.error("Profile loading error:", error);

        if (studentName) studentName.textContent = "Student";
        if (profileName) profileName.textContent = "Profile unavailable";
        if (profileEmail) profileEmail.textContent = "Please refresh the page.";

    }
}


// ================================================
// 16. EMPTY ASSESSMENT STATE
// ================================================

function showEmptyAssessment() {

    const profileStatus = document.getElementById("careerProfileStatus");
    const profileDescription = document.getElementById("careerProfileDescription");
    const profileLink = document.getElementById("careerProfileLink");
    const matchesStatus = document.getElementById("careerMatchesStatus");

    const skillStatus = document.getElementById("skillDevelopmentStatus");
    const skillDescription = document.getElementById("skillDevelopmentDescription");

    if (profileStatus) profileStatus.textContent = "Not Started";

    if (profileDescription) {
        profileDescription.textContent =
            "Complete your Career DNA assessment.";
    }

    if (profileLink) {
        profileLink.textContent = "Build your profile →";
        profileLink.href = "assessment.html";
    }

    if (matchesStatus) {
        matchesStatus.textContent = "Discover";
    }

    if (skillStatus) {
        skillStatus.textContent = "0 Skills";
    }

    if (skillDescription) {
        skillDescription.textContent = "Complete your assessment to identify skill gaps.";
    }

    if (recommendationStatus) {
        recommendationStatus.textContent =
            "Complete your assessment to receive career recommendations.";
    }

    if (recommendationContainer) {

        recommendationContainer.innerHTML = `
            <article class="career-card empty-career-card">
                <div class="career-icon purple">✦</div>
                <h3>Discover Your Career Path</h3>
                <p>
                    Complete your Career DNA assessment to receive
                    personalized career recommendations.
                </p>
                <a href="assessment.html" class="primary-button">
                    Start Assessment →
                </a>
            </article>
        `;
    }

    if (skillGapContent) {

        skillGapContent.innerHTML = `
            <div class="empty-icon">⌁</div>
            <h3>Your skill analysis is waiting</h3>
            <p>
                Complete your Career DNA assessment to discover
                your matched and missing skills.
            </p>
            <a href="assessment.html" class="secondary-button">
                Start Assessment →
            </a>
        `;
    }

    const dnaInsights = document.getElementById("careerDNAInsights");

    if (dnaInsights) dnaInsights.remove();

    updateCareerMatchChart([]);
    updateSkillGapChart(null);
}


// ================================================
// 17. CAREER DNA PROFILE INSIGHTS
// ================================================

function renderCareerDNAInsights(data) {

    const careerPanel = document.querySelector(".career-panel");

    if (!careerPanel) return;

    let insights = document.getElementById("careerDNAInsights");

    if (!insights) {

        insights = document.createElement("div");
        insights.id = "careerDNAInsights";
        insights.className = "career-dna-insights";

        const features = careerPanel.querySelector(".discovery-features");

        if (features) {
            features.insertAdjacentElement("afterend", insights);
        } else {
            careerPanel.appendChild(insights);
        }
    }

    const skills = Array.isArray(data.skills) ? data.skills : [];
    const interests = Array.isArray(data.interests) ? data.interests : [];
    const strengths = Array.isArray(data.strengths) ? data.strengths : [];
    const preferences = Array.isArray(data.work_preferences)
        ? data.work_preferences
        : [];

    const education = data.education_level || "Not specified";
    const branch = data.branch || "Not specified";
    const graduation = data.graduation_year || "Not specified";
    const goal = data.career_goals || "Not specified";
    const hours = Number(data.learning_hours_per_week) || 0;

    insights.innerHTML = `

        <div class="dna-summary-item">
            <strong>EDUCATION</strong>
            <p>${escapeHTML(education)}</p>
        </div>

        <div class="dna-summary-item">
            <strong>BRANCH / STREAM</strong>
            <p>${escapeHTML(branch)}</p>
        </div>

        <div class="dna-summary-item">
            <strong>GRADUATION YEAR</strong>
            <p>${escapeHTML(graduation)}</p>
        </div>

        <div class="dna-summary-item">
            <strong>CAREER GOAL</strong>
            <p>${escapeHTML(goal)}</p>
        </div>

        <div class="dna-summary-item">
            <strong>YOUR INTERESTS</strong>
            <p>${formatArray(interests)}</p>
        </div>

        <div class="dna-summary-item">
            <strong>YOUR STRENGTHS</strong>
            <p>${formatArray(strengths)}</p>
        </div>

        <div class="dna-summary-item">
            <strong>EXISTING SKILLS</strong>
            <p>${formatArray(skills)}</p>
        </div>

        <div class="dna-summary-item">
            <strong>WORK PREFERENCES</strong>
            <p>${formatArray(preferences)}</p>
        </div>

        <div class="dna-summary-item">
            <strong>WEEKLY LEARNING TIME</strong>
            <p>${hours} hours per week</p>
        </div>

        <div class="dna-summary-item">
            <strong>LEARNING BUDGET</strong>
            <p>${escapeHTML(data.budget_range || "Not specified")}</p>
        </div>

    `;
}


// ================================================
// 18. UPDATE DASHBOARD WITH ASSESSMENT
// ================================================

function updateDashboardWithAssessment(data) {

    const profileStatus = document.getElementById("careerProfileStatus");
    const profileDescription = document.getElementById("careerProfileDescription");
    const profileLink = document.getElementById("careerProfileLink");

    if (profileStatus) {
        profileStatus.textContent = "Completed";
    }

    if (profileDescription) {
        profileDescription.textContent =
            `Goal: ${data.career_goals || "Not specified"} • ${data.branch || "Student"}`;
    }

    if (profileLink) {
        profileLink.textContent = "Edit your profile →";
        profileLink.href = "assessment.html";
    }

    const skills = Array.isArray(data.skills) ? data.skills : [];

    const skillStatus = document.getElementById("skillDevelopmentStatus");
    const skillDescription = document.getElementById("skillDevelopmentDescription");

    if (skillStatus) {
        skillStatus.textContent = `${skills.length} Skills`;
    }

    if (skillDescription) {
        skillDescription.textContent =
            `${(data.interests || []).length} interests • ${(data.strengths || []).length} strengths in your profile.`;
    }

    const roadmapStatus = document.getElementById("roadmapStatus");
    const roadmapDescription = document.getElementById("roadmapDescription");

    if (roadmapStatus) {
        roadmapStatus.textContent = "90 Days";
    }

    if (roadmapDescription) {

        const hours = Number(data.learning_hours_per_week) || 0;

        roadmapDescription.textContent =
            `${hours} learning hours per week available.`;
    }

    const assessmentAction = document.getElementById("assessmentAction");

    if (assessmentAction) {
        assessmentAction.textContent = "Update Career Assessment →";
    }

    // Display complete Career DNA profile.
    renderCareerDNAInsights(data);
}


// ================================================
// 19. LOAD SAVED CAREER DNA
// ================================================

async function loadCareerAssessment() {

    if (!token) return;

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/assessment/`,
            {
                method: "GET",

                headers: {
                    "Accept": "application/json",
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (response.status === 404) {
            showEmptyAssessment();
            return;
        }

        const result = await handleAPIResponse(response);

        if (!result.assessment) {
            throw new Error("Assessment information is missing.");
        }

        updateDashboardWithAssessment(result.assessment);

    } catch (error) {

        console.error("Assessment loading error:", error);

        const status = document.getElementById("careerProfileStatus");
        const description = document.getElementById("careerProfileDescription");

        if (status) status.textContent = "Unavailable";

        if (description) {
            description.textContent =
                "Unable to load assessment. Please refresh.";
        }
    }
}


// ================================================
// 20. ROADMAP DATA HELPERS
// ================================================

function getRoadmapPayload(data) {

    return data?.roadmap_data ||
        data?.roadmap ||
        data?.data?.roadmap_data ||
        data?.data?.roadmap ||
        data;
}


function getRoadmapWeeks(roadmap) {

    if (Array.isArray(roadmap?.weeks)) return roadmap.weeks;
    if (Array.isArray(roadmap?.roadmap?.weeks)) return roadmap.roadmap.weeks;
    if (Array.isArray(roadmap?.plan?.weeks)) return roadmap.plan.weeks;

    return [];
}


function getRoadmapTasks(weeks) {

    return weeks.flatMap(week =>
        Array.isArray(week?.tasks) ? week.tasks : []
    );
}


function getCurrentLearningStage(weeks, completedTasks, totalTasks) {

    if (!totalTasks) return "Roadmap ready";

    const progress = completedTasks / totalTasks;

    if (progress >= 1) return "Career Preparation completed";
    if (progress >= 0.75) return "Career Preparation";
    if (progress >= 0.5) return "Project Development";
    if (progress >= 0.25) return "Skill Development";

    const currentWeek = weeks.find(week =>
        Array.isArray(week.tasks) &&
        week.tasks.some(task => !task.completed)
    );

    const weekNumber = Number(
        currentWeek?.week_number ||
        currentWeek?.week ||
        currentWeek?.weekNumber ||
        1
    );

    if (weekNumber >= 12) return "Career Preparation";
    if (weekNumber >= 9) return "Project Development";
    if (weekNumber >= 5) return "Skill Development";

    return "Foundation";
}


// ================================================
// 21. RENDER ROADMAP PROGRESS
// ================================================

function renderRoadmapProgress(roadmap, sourceData = {}) {

    const roadmapStatus = document.getElementById("roadmapStatus");
    const roadmapDescription = document.getElementById("roadmapDescription");

    const weeks = getRoadmapWeeks(roadmap);
    const tasks = getRoadmapTasks(weeks);

    const totalTasks = Number(
        sourceData.total_tasks ??
        roadmap.total_tasks ??
        tasks.length
    );

    const completedFromTasks = tasks.filter(
        task => task.completed === true
    ).length;

    const completedTasks = Number(
        sourceData.completed_tasks ??
        roadmap.completed_tasks ??
        completedFromTasks
    );

    const safeTotal = Math.max(0, totalTasks || 0);

    const safeCompleted = Math.max(
        0,
        Math.min(completedTasks || 0, safeTotal)
    );

    const percentage = safeTotal
        ? Math.round((safeCompleted / safeTotal) * 100)
        : 0;

    const targetCareer =
        sourceData.target_career ||
        roadmap.target_career ||
        roadmap.career_goal ||
        roadmap.targetCareer ||
        "Your target career";

    const durationDays = Number(
        sourceData.duration_days ||
        roadmap.duration_days ||
        roadmap.duration ||
        90
    );

    const stage = getCurrentLearningStage(
        weeks,
        safeCompleted,
        safeTotal
    );

    if (roadmapStatus) {
        roadmapStatus.textContent = safeTotal
            ? `${safeCompleted}/${safeTotal} Tasks`
            : `${durationDays} Days`;
    }

    if (roadmapDescription) {
        roadmapDescription.textContent = safeTotal
            ? `${percentage}% completed • ${targetCareer}`
            : `Your ${durationDays}-day roadmap is ready.`;
    }

    updateRoadmapProgressChart(safeCompleted, safeTotal);

    if (roadmapDescription) {

        let progressPanel = document.getElementById(
            "dashboardRoadmapProgress"
        );

        if (!progressPanel) {

            progressPanel = document.createElement("div");
            progressPanel.id = "dashboardRoadmapProgress";

            progressPanel.style.marginTop = "12px";
            progressPanel.style.width = "100%";

            roadmapDescription.insertAdjacentElement(
                "afterend",
                progressPanel
            );
        }

        progressPanel.innerHTML = `

            <div style="
                display:flex;
                justify-content:space-between;
                gap:12px;
                align-items:center;
                margin-bottom:7px;
                font-size:13px;
            ">
                <span>Roadmap progress</span>
                <strong>${percentage}%</strong>
            </div>

            <div
                role="progressbar"
                aria-label="Roadmap progress"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow="${percentage}"
                style="
                    height:8px;
                    width:100%;
                    overflow:hidden;
                    border-radius:99px;
                    background:rgba(148,163,184,.2);
                "
            >
                <div style="
                    height:100%;
                    width:${percentage}%;
                    border-radius:99px;
                    background:linear-gradient(90deg,#8b5cf6,#c084fc,#60a5fa);
                    transition:width .5s ease;
                "></div>
            </div>

            <p style="
                margin:9px 0 0;
                font-size:12px;
                line-height:1.5;
            ">
                <strong>Current stage:</strong>
                ${escapeHTML(stage)}
            </p>

            <a
                href="roadmap.html"
                style="
                    display:inline-block;
                    margin-top:8px;
                    font-size:13px;
                    color:#b9a4ff;
                "
            >
                Continue Roadmap →
            </a>

        `;
    }
}


// ================================================
// 22. LOAD SAVED ROADMAP
// ================================================

async function loadSavedRoadmap() {

    if (!token) return;

    const roadmapStatus = document.getElementById("roadmapStatus");
    const roadmapDescription = document.getElementById("roadmapDescription");

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/roadmap/`,
            {
                method: "GET",

                headers: {
                    "Accept": "application/json",
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (response.status === 404) {

            if (roadmapStatus) {
                roadmapStatus.textContent = "Not Generated";
            }

            if (roadmapDescription) {
                roadmapDescription.textContent =
                    "Generate your personalized roadmap to start tracking progress.";
            }

            const oldPanel = document.getElementById(
                "dashboardRoadmapProgress"
            );

            if (oldPanel) oldPanel.remove();

            updateRoadmapProgressChart(0, 0);

            return;
        }

        const data = await handleAPIResponse(response);
        const roadmap = getRoadmapPayload(data);

        if (!roadmap || typeof roadmap !== "object") {
            throw new Error(
                "Roadmap information is missing from the API response."
            );
        }

        renderRoadmapProgress(roadmap, data);

    } catch (error) {

        console.error("Roadmap loading error:", error);

        if (roadmapStatus) {
            roadmapStatus.textContent = "Unavailable";
        }

        if (roadmapDescription) {
            roadmapDescription.textContent =
                "Unable to load roadmap progress. Open the Roadmap page to try again.";
        }

        const oldPanel = document.getElementById(
            "dashboardRoadmapProgress"
        );

        if (oldPanel) oldPanel.remove();

        updateRoadmapProgressChart(0, 0);
    }
}


// ================================================
// 23. CURRENT DATE
// ================================================

function displayDate() {

    const dateElement = document.getElementById("currentDate");

    if (!dateElement) return;

    dateElement.textContent = new Date().toLocaleDateString(
        "en-IN",
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );
}


// ================================================
// 24. CAREER RECOMMENDATION CARDS
// ================================================

function renderCareerRecommendations(recommendations) {

    if (!recommendationContainer) return;

    if (!Array.isArray(recommendations) || !recommendations.length) {

        recommendationContainer.innerHTML = `
            <article class="career-card">
                <h3>No recommendations found</h3>
                <p>
                    Complete your Career DNA assessment to receive
                    personalized recommendations.
                </p>
                <a href="assessment.html">Complete Assessment →</a>
            </article>
        `;

        return;
    }

    recommendationContainer.innerHTML = recommendations.map(
        (career, index) => {

            const score = Math.max(
                0,
                Math.min(100, Number(career.compatibility_score) || 0)
            );

            const skillMatch = Number(career.skill_match) || 0;
            const interestMatch = Number(career.interest_match) || 0;
            const strengthMatch = Number(career.strength_match) || 0;

            const matchedSkills = Array.isArray(career.matched_skills)
                ? career.matched_skills
                : [];

            const missingSkills = Array.isArray(career.missing_skills)
                ? career.missing_skills
                : [];

            return `
                <article class="career-card recommendation-card">

                    <div class="recommendation-top">
                        <span class="career-rank">
                            #${index + 1} MATCH
                        </span>

                        <span class="match-score">
                            ${score.toFixed(1)}%
                        </span>
                    </div>

                    <h3>${escapeHTML(career.career)}</h3>

                    <span class="career-category">
                        ${escapeHTML(career.category)}
                    </span>

                    <p>${escapeHTML(career.description)}</p>

                    <div class="match-progress">
                        <div
                            class="match-progress-fill"
                            style="width:${score}%">
                        </div>
                    </div>

                    <div class="match-breakdown">
                        <span>Skills: ${skillMatch.toFixed(1)}%</span>
                        <span>Interests: ${interestMatch.toFixed(1)}%</span>
                        <span>Strengths: ${strengthMatch.toFixed(1)}%</span>
                    </div>

                    <div class="skill-list">
                        <strong>✓ Matched Skills</strong>

                        <div>
                            ${
                                matchedSkills.length
                                    ? matchedSkills.map(skill => `
                                        <span class="skill-tag matched">
                                            ${escapeHTML(skill)}
                                        </span>
                                    `).join("")
                                    : "<span>No matched skills listed.</span>"
                            }
                        </div>
                    </div>

                    <div class="skill-list">
                        <strong>＋ Skills to Improve</strong>

                        <div>
                            ${
                                missingSkills.length
                                    ? missingSkills.map(skill => `
                                        <span class="skill-tag missing">
                                            ${escapeHTML(skill)}
                                        </span>
                                    `).join("")
                                    : "<span>No missing skills identified.</span>"
                            }
                        </div>
                    </div>

                </article>
            `;

        }
    ).join("");
}


// ================================================
// 25. SKILL GAP ANALYSIS
// ================================================

function renderSkillGap(recommendations) {

    if (!skillGapContent) return;

    if (!Array.isArray(recommendations) || !recommendations.length) {

        skillGapContent.innerHTML = `
            <h3>Skill analysis unavailable</h3>
            <p>Complete your assessment to identify your skill gaps.</p>
        `;

        return;
    }

    const career = recommendations[0];

    const matchedSkills = Array.isArray(career.matched_skills)
        ? career.matched_skills
        : [];

    const missingSkills = Array.isArray(career.missing_skills)
        ? career.missing_skills
        : [];

    const score = Math.max(
        0,
        Math.min(100, Number(career.compatibility_score) || 0)
    );

    skillGapContent.innerHTML = `

        <div class="skill-gap-header">

            <span class="section-tag">
                YOUR TOP CAREER MATCH
            </span>

            <h3>${escapeHTML(career.career)}</h3>

            <p>
                Your current compatibility score:
                <strong>${score.toFixed(1)}%</strong>
            </p>

        </div>

        <div class="skill-gap-columns">

            <div class="skill-gap-column">

                <h4>✓ Your Matched Skills (${matchedSkills.length})</h4>

                <div class="skill-gap-tags">
                    ${
                        matchedSkills.length
                            ? matchedSkills.map(skill => `
                                <span class="skill-tag matched">
                                    ${escapeHTML(skill)}
                                </span>
                            `).join("")
                            : "<p>No matched skills available.</p>"
                    }
                </div>

            </div>

            <div class="skill-gap-column">

                <h4>＋ Skills You Should Develop (${missingSkills.length})</h4>

                <div class="skill-gap-tags">
                    ${
                        missingSkills.length
                            ? missingSkills.map(skill => `
                                <span class="skill-tag missing">
                                    ${escapeHTML(skill)}
                                </span>
                            `).join("")
                            : "<p>No missing skills identified.</p>"
                    }
                </div>

            </div>

        </div>

        <div class="skill-gap-note">
            <strong>Your next step:</strong>
            Focus on developing the missing skills to improve
            your readiness for ${escapeHTML(career.career)}.
        </div>

    `;
}
// ================================================
// CAREERPILOT - CAREER PERFORMANCE SUMMARY
// ================================================

function renderCareerPerformanceSummary(recommendations, totalCount) {

    if (!Array.isArray(recommendations) || !recommendations.length) {
        return;
    }

    const topCareer = recommendations[0];

    const matchedSkills = Array.isArray(topCareer.matched_skills)
        ? topCareer.matched_skills
        : [];

    const missingSkills = Array.isArray(topCareer.missing_skills)
        ? topCareer.missing_skills
        : [];

    const score = Number(topCareer.compatibility_score) || 0;

    // Create the summary section only once.
    let summary = document.getElementById("careerPerformanceSummary");

    if (!summary) {

        summary = document.createElement("section");

               summary.id = "careerPerformanceSummary";
        summary.className = "career-performance-section";

        // Place Career Performance Summary after Quick Statistics.
        const statsSection = document.querySelector(".stats-grid");

        if (statsSection) {
            statsSection.insertAdjacentElement("afterend", summary);
        } else {
            document.querySelector(".main-content")?.appendChild(summary);
        }
    }

    summary.innerHTML = `
        <div class="performance-heading">
            <div>
                <span class="section-tag">YOUR CAREER AT A GLANCE</span>
                <h2>Career Performance Summary</h2>
                <p>Your personalized career readiness snapshot.</p>
            </div>

            <div class="performance-heading-icon">✦</div>
        </div>

        <div class="performance-stats-grid">

            <article class="performance-stat-card stat-purple">
                <div class="performance-stat-top">
                    <span class="performance-stat-label">CAREER MATCHES</span>
                    <span class="performance-stat-icon">✦</span>
                </div>

                <strong class="performance-stat-value">
                    ${Number(totalCount) || recommendations.length}
                </strong>

                <span class="performance-stat-caption">
                    Personalized career paths
                </span>
            </article>

            <article class="performance-stat-card stat-green">
                <div class="performance-stat-top">
                    <span class="performance-stat-label">MATCHED SKILLS</span>
                    <span class="performance-stat-icon">✓</span>
                </div>

                <strong class="performance-stat-value">
                    ${matchedSkills.length}
                </strong>

                <span class="performance-stat-caption">
                    Skills you already have
                </span>
            </article>

            <article class="performance-stat-card stat-blue">
                <div class="performance-stat-top">
                    <span class="performance-stat-label">TOP COMPATIBILITY</span>
                    <span class="performance-stat-icon">↗</span>
                </div>

                <strong class="performance-stat-value">
                    ${score.toFixed(1)}%
                </strong>

                <span class="performance-stat-caption">
                    Your strongest career match
                </span>
            </article>

            <article class="performance-stat-card stat-orange">
                <div class="performance-stat-top">
                    <span class="performance-stat-label">SKILLS TO IMPROVE</span>
                    <span class="performance-stat-icon">＋</span>
                </div>

                <strong class="performance-stat-value">
                    ${missingSkills.length}
                </strong>

                <span class="performance-stat-caption">
                    Areas to develop next
                </span>
            </article>

        </div>

        <div class="performance-career-highlight">

            <div class="performance-career-info">
                <span class="performance-highlight-label">
                    ✦ YOUR TOP RECOMMENDED CAREER
                </span>

                <h3>${escapeHTML(topCareer.career)}</h3>

                <p>
                    ${escapeHTML(topCareer.description || "Your strongest recommended career path.")}
                </p>
            </div>

            <div class="performance-career-score">
                <strong>${score.toFixed(1)}%</strong>
                <span>Compatibility</span>
            </div>

            <div class="performance-missing-skills">
                <span>YOUR NEXT SKILLS TO DEVELOP</span>

                <div class="performance-skill-tags">
                    ${
                        missingSkills.length
                            ? missingSkills.map(skill => `
                                <span>${escapeHTML(skill)}</span>
                            `).join("")
                            : "<span>You're all caught up!</span>"
                    }
                </div>
            </div>

        </div>
    `;
}

// ================================================
// 26. LOAD CAREER RECOMMENDATIONS
// ================================================

async function loadCareerRecommendations() {

    if (!token) return;

    if (refreshButton) {
        refreshButton.disabled = true;
        refreshButton.textContent = "Analyzing...";
    }

    if (recommendationStatus) {
        recommendationStatus.textContent =
            "Analyzing your Career DNA profile...";
    }

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/careers/recommendations`,
            {
                method: "GET",

                headers: {
                    "Accept": "application/json",
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await handleAPIResponse(response);

        if (!Array.isArray(data.recommendations)) {
            throw new Error(
                "Invalid career recommendation response."
            );
        }

        const recommendations = data.recommendations;
        const topCareer = recommendations[0];
        // Render the new Career Performance Summary.
renderCareerPerformanceSummary(
    recommendations,
    data.total_recommendations
);

        // Recommendation cards.
        renderCareerRecommendations(recommendations);

        // Skill gap analysis.
        renderSkillGap(recommendations);

        // Charts.
        updateCareerMatchChart(recommendations);
        updateSkillGapChart(topCareer || null);

        // Quick statistics.
        const matchesStatus = document.getElementById("careerMatchesStatus");

        const matchesDescription = document.getElementById(
            "careerMatchesDescription"
        );

        const skillStatus = document.getElementById(
            "skillDevelopmentStatus"
        );

        const skillDescription = document.getElementById(
            "skillDevelopmentDescription"
        );

        if (matchesStatus) {
            matchesStatus.textContent =
                data.total_recommendations ?? recommendations.length;
        }

        if (topCareer && matchesDescription) {

            const score = Number(topCareer.compatibility_score) || 0;

            matchesDescription.textContent =
                `Top match: ${topCareer.career} (${score.toFixed(1)}%).`;
        } else if (matchesDescription) {

            matchesDescription.textContent =
                "No career matches available yet.";
        }

        if (topCareer) {

            const matchedSkills = Array.isArray(topCareer.matched_skills)
                ? topCareer.matched_skills
                : [];

            const missingSkills = Array.isArray(topCareer.missing_skills)
                ? topCareer.missing_skills
                : [];

            if (skillStatus) {
                skillStatus.textContent =
                    `${matchedSkills.length} Matched`;
            }

            if (skillDescription) {
                skillDescription.textContent =
                    `${missingSkills.length} skills to develop for ${topCareer.career}.`;
            }

        }

        if (recommendationStatus) {
            recommendationStatus.textContent =
                `${recommendations.length} personalized career recommendations found.`;
        }

    } catch (error) {

        console.error("Career recommendation error:", error);

        if (recommendationStatus) {
            recommendationStatus.textContent = error.message;
        }

        if (recommendationContainer) {

            recommendationContainer.innerHTML = `
                <article class="career-card error-card">
                    <h3>Recommendations unavailable</h3>
                    <p>${escapeHTML(error.message)}</p>
                    <a href="assessment.html">
                        Review Career Assessment →
                    </a>
                </article>
            `;
        }

        if (skillGapContent) {

            skillGapContent.innerHTML = `
                <h3>Skill analysis unavailable</h3>
                <p>Please check your assessment and try again.</p>
            `;
        }

        updateCareerMatchChart([]);
        updateSkillGapChart(null);

    } finally {

        if (refreshButton) {
            refreshButton.disabled = false;
            refreshButton.textContent = "↻ Refresh Recommendations";
        }
    }
}


// ================================================
// 27. REFRESH RECOMMENDATIONS
// ================================================

if (refreshButton) {

    refreshButton.addEventListener(
        "click",
        loadCareerRecommendations
    );

}


// ================================================
// 28. MOBILE SIDEBAR
// ================================================

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");


function openSidebar() {

    sidebar?.classList.add("open");
    sidebarOverlay?.classList.add("show");

}


function closeSidebar() {

    sidebar?.classList.remove("open");
    sidebarOverlay?.classList.remove("show");

}


if (menuToggle) {

    menuToggle.addEventListener("click", () => {

        if (sidebar?.classList.contains("open")) {
            closeSidebar();
        } else {
            openSidebar();
        }

    });

}


if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", closeSidebar);
}


document.querySelectorAll(".sidebar-nav .nav-item").forEach(link => {

    link.addEventListener("click", () => {

        closeSidebar();

        document.querySelectorAll(".sidebar-nav .nav-item")
            .forEach(item => item.classList.remove("active"));

        link.classList.add("active");

    });

});


// ================================================
// 29. LOGOUT BUTTON
// ================================================

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", () => {

        const confirmLogout = window.confirm(
            "Are you sure you want to logout?"
        );

        if (confirmLogout) {
            logoutUser();
        }

    });

}

/* ================================================
   CAREERPILOT AI - RESUME ANALYZER
================================================ */

const resumeForm = document.getElementById("resumeAnalyzerForm");
const resumeFileInput = document.getElementById("resumeFile");
const resumeFileName = document.getElementById("resumeFileName");
const resumeStatus = document.getElementById("resumeAnalysisStatus");
const resumeResults = document.getElementById("resumeAnalysisResults");
const analyzeResumeButton = document.getElementById("analyzeResumeButton");


// Display selected PDF filename.
if (resumeFileInput) {

    resumeFileInput.addEventListener("change", () => {

        const file = resumeFileInput.files[0];

        if (!file) {
            resumeFileName.textContent = "No file selected";
            return;
        }

        resumeFileName.textContent = file.name;

    });

}


// Safely render AI-generated lists.
function renderResumeList(items) {

    if (!Array.isArray(items) || !items.length) {
        return "<p>None identified.</p>";
    }

    return `
        <ul>
            ${items.map(item => `
                <li>${escapeHTML(item)}</li>
            `).join("")}
        </ul>
    `;
}


// Render resume analysis.
function renderResumeAnalysis(analysis) {

    if (!resumeResults || !analysis) return;

    const score = Math.max(
        0,
        Math.min(100, Number(analysis.resume_score) || 0)
    );

    const sectionFeedback = analysis.section_feedback || {};

    resumeResults.innerHTML = `

        <div class="resume-result-header">

            <span class="section-tag">AI ANALYSIS COMPLETE</span>

            <h3>Your Resume Report</h3>

            <div class="resume-score">
                <strong>${score}%</strong>
                <span>Resume Score</span>
            </div>

            <div class="resume-score-bar">
                <div style="width:${score}%"></div>
            </div>

            <p>${escapeHTML(analysis.overall_feedback || "")}</p>

        </div>

        <div class="resume-result-card">
            <h4>Career Suitability</h4>
            <p>${escapeHTML(analysis.career_suitability || "No feedback available.")}</p>
        </div>

        <div class="resume-result-grid">

            <div class="resume-result-card">
                <h4>✓ Detected Skills</h4>
                ${renderResumeList(analysis.detected_skills)}
            </div>

            <div class="resume-result-card">
                <h4>＋ Missing Skills</h4>
                ${renderResumeList(analysis.missing_skills)}
            </div>

        </div>

        <div class="resume-result-card">
            <h4>✦ Your Strengths</h4>
            ${renderResumeList(analysis.strengths)}
        </div>

        <div class="resume-result-card">
            <h4>↗ Recommended Improvements</h4>
            ${renderResumeList(analysis.improvements)}
        </div>

        <div class="resume-result-card">
            <h4>Section-by-Section Feedback</h4>

            <div class="resume-feedback-item">
                <strong>Education</strong>
                <p>${escapeHTML(sectionFeedback.education || "No feedback available.")}</p>
            </div>

            <div class="resume-feedback-item">
                <strong>Skills</strong>
                <p>${escapeHTML(sectionFeedback.skills || "No feedback available.")}</p>
            </div>

            <div class="resume-feedback-item">
                <strong>Projects</strong>
                <p>${escapeHTML(sectionFeedback.projects || "No feedback available.")}</p>
            </div>

            <div class="resume-feedback-item">
                <strong>Experience</strong>
                <p>${escapeHTML(sectionFeedback.experience || "No feedback available.")}</p>
            </div>
        </div>

        <div class="resume-result-card">
            <h4>Recommended Projects</h4>
            ${renderResumeList(analysis.recommended_projects)}
        </div>

    `;

    resumeResults.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


// Submit resume for AI analysis.
if (resumeForm) {

    resumeForm.addEventListener("submit", async event => {

        event.preventDefault();

        const file = resumeFileInput?.files[0];

        if (!file) {
            resumeStatus.textContent = "Please select a PDF resume.";
            return;
        }

        if (!file.name.toLowerCase().endsWith(".pdf") ||
            file.type !== "application/pdf") {

            resumeStatus.textContent = "Please upload a valid PDF file.";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            resumeStatus.textContent = "File size must not exceed 5 MB.";
            return;
        }

        const targetCareer =
            document.getElementById("targetCareer")?.value.trim() ||
            "General technology career";

        const formData = new FormData();

        formData.append("file", file);
        formData.append("target_career", targetCareer);

        analyzeResumeButton.disabled = true;
        analyzeResumeButton.textContent = "Analyzing Your Resume...";

        resumeStatus.textContent =
            "Reading your resume and generating AI feedback. Please wait.";

        resumeResults.innerHTML = "";

        try {

            const response = await fetch(
                `${API_BASE_URL}/api/resume/analyze`,
                {
                    method: "POST",

                    headers: {
                        "Authorization": `Bearer ${token}`
                    },

                    body: formData
                }
            );

            const data = await handleAPIResponse(response);

            if (!data.analysis) {
                throw new Error("Resume analysis data was not returned.");
            }

            resumeStatus.textContent =
                "Your resume has been analyzed successfully!";

            renderResumeAnalysis(data.analysis);

        } catch (error) {

            console.error("Resume analysis error:", error);

            resumeStatus.textContent =
                error.message || "Unable to analyze your resume.";

        } finally {

            analyzeResumeButton.disabled = false;
            analyzeResumeButton.textContent = "✦ Analyze My Resume";

        }

    });

}


// ================================================
// 30. INITIALIZE DASHBOARD
// ================================================

async function initializeDashboard() {

    if (!token) return;

    displayDate();

    createAnalyticsSection();

    await loadChartLibrary();

    // First load user profile and Career DNA.
    await Promise.all([
        loadStudentProfile(),
        loadCareerAssessment()
    ]);

    // Then load career matches and roadmap.
    await Promise.all([
        loadCareerRecommendations(),
        loadSavedRoadmap()
    ]);

}


// Start dashboard.
initializeDashboard();


/* =========================================
   CAREERPILOT AI - WHAT-IF CAREER SIMULATOR
========================================= */

(() => {
    const form = document.getElementById("whatIfForm");

    if (!form) return;

    const careerInput = document.getElementById("whatIfCareer");
    const skillsInput = document.getElementById("whatIfSkills");
    const button = document.getElementById("whatIfButton");
    const status = document.getElementById("whatIfStatus");
    const resultBox = document.getElementById("whatIfResult");

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function renderSkills(skills, emptyMessage) {
        if (!skills || skills.length === 0) {
            return `<p class="simulator-no-skills">${emptyMessage}</p>`;
        }

        return `
            <div class="simulator-skill-list">
                ${skills.map(skill =>
                    `<span class="simulator-skill-tag">${escapeHTML(skill)}</span>`
                ).join("")}
            </div>
        `;
    }

    function renderResults(data) {
        const current = Number(data.current_score) || 0;
        const simulated = Number(data.simulated_score) || 0;
        const improvement = Number(data.score_improvement) || 0;

        const currentWidth = Math.max(0, Math.min(100, current));
        const simulatedWidth = Math.max(0, Math.min(100, simulated));

        resultBox.innerHTML = `
            <div class="simulator-results">

                <div class="simulator-result-top">
                    <div>
                        <span class="simulator-result-label">SIMULATION RESULTS</span>
                        <h3>${escapeHTML(data.career)}</h3>
                        <p>${escapeHTML(data.category)}</p>
                    </div>
                    <div class="simulator-growth-icon">↗</div>
                </div>

                <div class="simulator-score-comparison">

                    <div class="simulator-score-card">
                        <span>Current compatibility</span>
                        <strong>${current.toFixed(1)}%</strong>
                        <div class="simulator-progress">
                            <div style="width:${currentWidth}%"></div>
                        </div>
                    </div>

                    <div class="simulator-score-card highlighted">
                        <span>Simulated compatibility</span>
                        <strong>${simulated.toFixed(1)}%</strong>
                        <div class="simulator-progress">
                            <div style="width:${simulatedWidth}%"></div>
                        </div>
                    </div>

                </div>

                <div class="simulator-improvement">
                    <div>
                        <span>Compatibility improvement</span>
                        <strong>${improvement > 0 ? "+" : ""}${improvement.toFixed(1)} points</strong>
                    </div>
                    <span class="simulator-improvement-icon">↑</span>
                </div>

                <div class="simulator-match-details">
                    <div>
                        <span>Current skill match</span>
                        <strong>${Number(data.current_skill_match).toFixed(1)}%</strong>
                    </div>
                    <div>
                        <span>Simulated skill match</span>
                        <strong>${Number(data.simulated_skill_match).toFixed(1)}%</strong>
                    </div>
                </div>

                <div class="simulator-skills-section">
                    <h4>Skills to learn</h4>
                    ${renderSkills(data.skills_to_learn, "No additional required skills selected.")}
                </div>

                <div class="simulator-skills-section">
                    <h4>Remaining skill gaps</h4>
                    ${renderSkills(data.simulated_missing_skills, "Excellent! No missing required skills in this simulation.")}
                </div>

                ${data.ignored_skills && data.ignored_skills.length ? `
                    <div class="simulator-skills-section">
                        <h4>Skills not counted for this career</h4>
                        ${renderSkills(data.ignored_skills, "")}
                    </div>
                ` : ""}

                <p class="simulator-result-message">
                    ${escapeHTML(data.message)}
                </p>

                <p class="simulator-disclaimer">
                    This is a hypothetical estimate based on your saved Career DNA
                    and the selected skills. Your actual profile has not been changed.
                </p>

            </div>
        `;
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const careerName = careerInput.value.trim();

        const additionalSkills = skillsInput.value
            .split(",")
            .map(skill => skill.trim())
            .filter(Boolean);

        if (!careerName || additionalSkills.length === 0) {
            status.textContent = "Please enter a career and at least one skill.";
            status.className = "simulator-status error";
            return;
        }

        const token = sessionStorage.getItem("careerpilot_token");

        if (!token) {
            status.textContent = "Your session has expired. Please log in again.";
            status.className = "simulator-status error";
            return;
        }

        button.disabled = true;
        button.textContent = "Simulating...";
        status.textContent = "Analyzing your career growth...";
        status.className = "simulator-status";

        try {
            const response = await fetch(
                `${window.location.origin}/api/whatif/simulate`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        career_name: careerName,
                        additional_skills: additionalSkills
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.detail || "Unable to complete career simulation."
                );
            }

            renderResults(result.simulation);

            status.textContent = "Career simulation completed successfully!";
            status.className = "simulator-status success";

        } catch (error) {
            status.textContent = error.message;
            status.className = "simulator-status error";
        } finally {
            button.disabled = false;
            button.innerHTML = "<span>⇄</span> Simulate My Career Growth";
        }
    });
})();
