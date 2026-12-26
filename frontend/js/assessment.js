
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. AUTHENTICATION
    // ==========================================

    const token = sessionStorage.getItem("careerpilot_token");

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    // ==========================================
    // 2. ELEMENTS
    // ==========================================

    const form = document.getElementById("assessmentForm");

    if (!form) {
        console.error("Assessment form not found.");
        return;
    }

    const steps = Array.from(form.querySelectorAll("[data-step]"));

    const stepLabel = document.getElementById("stepLabel");
    const progressPercent = document.getElementById("progressPercent");
    const progressBar = document.getElementById("progressBar");

    const prevButton = document.getElementById("prevButton");
    const nextButton = document.getElementById("nextButton");
    const submitButton = document.getElementById("submitButton");

    const message = document.getElementById("assessmentMessage");

    const totalSteps = steps.length;

    let currentStep = 0;
    let isSubmitting = false;

    if (!totalSteps || !prevButton || !nextButton || !submitButton) {
        console.error("Assessment elements are missing.");
        return;
    }

    // ==========================================
    // 3. MESSAGES
    // ==========================================

    function showMessage(text, type = "error") {
        if (!message) {
            alert(text);
            return;
        }

        message.textContent = text;
        message.className = `assessment-message ${type}`;
        message.style.display = "block";
    }

    function clearMessage() {
        if (!message) return;

        message.textContent = "";
        message.className = "assessment-message";
        message.style.display = "none";
    }

    // ==========================================
    // 4. CHECKBOX VALUES
    // ==========================================

    function getCheckedValues(name) {
        return Array.from(
            form.querySelectorAll(`input[name="${name}"]:checked`)
        ).map(input => input.value);
    }

    // ==========================================
    // 5. STEP NAVIGATION
    // ==========================================

    function showStep(index) {

        if (index < 0 || index >= totalSteps) return;

        currentStep = index;

        steps.forEach((step, i) => {
            step.classList.toggle("active", i === index);
        });

        const isLastStep = index === totalSteps - 1;
        const progress = Math.round(((index + 1) / totalSteps) * 100);

        if (stepLabel) {
            stepLabel.textContent = `Step ${index + 1} of ${totalSteps}`;
        }

        if (progressPercent) {
            progressPercent.textContent = `${progress}%`;
        }

        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }

        prevButton.disabled = index === 0;

        nextButton.hidden = isLastStep;
        submitButton.hidden = !isLastStep;

        clearMessage();

        form.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    // ==========================================
    // 6. VALIDATION
    // ==========================================

    function validateCurrentStep() {

        clearMessage();

        const activeStep = steps[currentStep];

        if (!activeStep) return false;

        const requiredFields = activeStep.querySelectorAll(
            'input[required], select[required], textarea[required]'
        );

        for (const field of requiredFields) {

            if (!field.checkValidity()) {
                field.reportValidity();
                return false;
            }
        }

        if (currentStep === 1 && !getCheckedValues("interests").length) {
            showMessage("Please select at least one interest.");
            return false;
        }

        if (currentStep === 2 && !getCheckedValues("skills").length) {
            showMessage("Please select at least one skill.");
            return false;
        }

        if (currentStep === 3) {

            if (!getCheckedValues("strengths").length) {
                showMessage("Please select at least one personal strength.");
                return false;
            }

            if (!getCheckedValues("work_preferences").length) {
                showMessage("Please select at least one work preference.");
                return false;
            }
        }

        return true;
    }

    // ==========================================
    // 7. BUTTON EVENTS
    // ==========================================

    prevButton.addEventListener("click", () => {
        showStep(currentStep - 1);
    });

    nextButton.addEventListener("click", () => {

        if (!validateCurrentStep()) return;

        showStep(currentStep + 1);
    });

    // ==========================================
    // 8. COLLECT FORM DATA
    // ==========================================

    function collectAssessmentData() {

        const getValue = id => {
            const element = document.getElementById(id);

            if (!element) {
                throw new Error(`Missing form field: ${id}`);
            }

            return element.value;
        };

        return {

            education_level: getValue("educationLevel"),

            branch: getValue("branch"),

            graduation_year: Number(getValue("graduationYear")),

            interests: getCheckedValues("interests"),

            skills: getCheckedValues("skills"),

            strengths: getCheckedValues("strengths"),

            work_preferences: getCheckedValues("work_preferences"),

            career_goals: getValue("careerGoals"),

            learning_hours_per_week: Number(getValue("learningHours")),

            budget_range: getValue("budgetRange")

        };
    }

    // ==========================================
    // 9. SUBMIT ASSESSMENT
    // ==========================================

    form.addEventListener("submit", async event => {

        event.preventDefault();

        if (currentStep !== totalSteps - 1 || isSubmitting) return;

        if (!validateCurrentStep()) return;

        isSubmitting = true;

        submitButton.disabled = true;
        submitButton.textContent = "Saving Your Career DNA...";

        clearMessage();

        try {

            const assessmentData = collectAssessmentData();

            const response = await fetch("/api/assessment/", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify(assessmentData)

            });

            if (response.status === 401) {

                sessionStorage.removeItem("careerpilot_token");
                sessionStorage.removeItem("careerpilot_user");

                window.location.href = "login.html";
                return;
            }

            let result = {};

            try {
                result = await response.json();
            } catch {
                result = {};
            }

            if (!response.ok) {

                let error = result.detail || result.message ||
                    "Unable to save your assessment.";

                if (Array.isArray(error)) {
                    error = error.map(item => item.msg || JSON.stringify(item)).join(", ");
                }

                throw new Error(error);
            }

            showMessage(
                result.message ||
                "Your Career DNA has been saved successfully!",
                "success"
            );

            submitButton.textContent = "✓ Assessment Completed";

            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 1800);

        } catch (error) {

            console.error("Assessment submission error:", error);

            showMessage(error.message || "Something went wrong. Please try again.");

            submitButton.disabled = false;
            submitButton.textContent = "Complete Assessment →";

            isSubmitting = false;
        }

    });

    // ==========================================
    // 10. INITIALIZE
    // ==========================================

    showStep(0);

    console.log("CareerPilot AI Assessment initialized successfully.");

});
