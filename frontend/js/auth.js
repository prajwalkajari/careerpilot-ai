
const API_BASE_URL = window.location.origin;

// Display messages
function showMessage(elementId, message, type = "error") {
    const element = document.getElementById(elementId);

    if (!element) return;

    element.textContent = message;
    element.className = `message ${type}`;
}

// Disable button while processing
function setLoading(button, loading, originalText) {
    button.disabled = loading;
    button.innerHTML = loading ? "Please wait..." : originalText;
}

// Registration
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const fullName = document.getElementById("fullName").value.trim();
        const email = document.getElementById("registerEmail").value.trim().toLowerCase();
        const password = document.getElementById("registerPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        const button = document.getElementById("registerButton");

        if (password !== confirmPassword) {
            showMessage("registerMessage", "Passwords do not match.");
            return;
        }

        if (password.length < 8) {
            showMessage("registerMessage", "Password must contain at least 8 characters.");
            return;
        }

        setLoading(button, true, "Create Account →");

        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    full_name: fullName,
                    email: email,
                    password: password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    typeof data.detail === "string"
                        ? data.detail
                        : "Registration failed. Please check your details."
                );
            }

            // Keep the access token only in this browser tab.
            sessionStorage.setItem("careerpilot_token", data.access_token);
            sessionStorage.setItem("careerpilot_user", JSON.stringify(data.user));

            showMessage(
                "registerMessage",
                "Account created successfully! Redirecting...",
                "success"
            );

            window.location.href = "dashboard.html";

        } catch (error) {
            showMessage("registerMessage", error.message);
        } finally {
            setLoading(button, false, "Create Account →");
        }
    });
}

// Login
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;

        const button = document.getElementById("loginButton");

        setLoading(button, true, "Sign In →");

        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    typeof data.detail === "string"
                        ? data.detail
                        : "Login failed. Please check your details."
                );
            }

            sessionStorage.setItem("careerpilot_token", data.access_token);
            sessionStorage.setItem("careerpilot_user", JSON.stringify(data.user));

            showMessage(
                "loginMessage",
                "Login successful! Redirecting...",
                "success"
            );

            window.location.href = "dashboard.html";

        } catch (error) {
            showMessage("loginMessage", error.message);
        } finally {
            setLoading(button, false, "Sign In →");
        }
    });
}
