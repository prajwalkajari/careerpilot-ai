
/* ==========================================
   CAREERPILOT AI - INTELLIGENT CAREER MENTOR
   Gemini API + JWT Authentication
========================================== */

const API_URL = "/api/ai-mentor/chat";

// DOM ELEMENTS
const chatMessages = document.getElementById("chatMessages");
const chatForm = document.getElementById("mentorForm");
const messageInput = document.getElementById("mentorInput");
const sendButton = document.getElementById("sendBtn");

const suggestionButtons = document.querySelectorAll(".suggestion-btn");

const clearChatButton = document.getElementById("clearChatButton");
const logoutButton = document.getElementById("logoutButton");

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const userAvatar = document.getElementById("userAvatar");

const token = sessionStorage.getItem("careerpilot_token");

let isSending = false;

// ==========================================
// AUTHENTICATION
// ==========================================

if (!token) {
    window.location.href = "login.html";
}

// ==========================================
// LOAD USER INFORMATION
// ==========================================

async function loadMentorUser() {

    if (!token) return;

    try {

        const response = await fetch("/api/auth/me", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            sessionStorage.removeItem("careerpilot_token");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) return;

        const user = await response.json();

        const name =
            user.full_name ||
            user.name ||
            user.username ||
            "Student";

        if (userAvatar) {
            userAvatar.textContent = name
                .split(" ")
                .map(part => part.charAt(0))
                .slice(0, 2)
                .join("")
                .toUpperCase();
        }

    } catch (error) {
        console.error("Unable to load mentor user:", error);
    }
}

loadMentorUser();

// ==========================================
// ESCAPE HTML FOR SAFE DISPLAY
// ==========================================

function escapeHTML(text) {

    return String(text).replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

// ==========================================
// FORMAT GEMINI MARKDOWN RESPONSE
// ==========================================

function formatMarkdown(text) {

    const lines = escapeHTML(text).split("\n");

    let html = "";
    let listType = null;
    let inCodeBlock = false;
    let codeContent = [];

    function closeList() {

        if (listType) {
            html += `</${listType}>`;
            listType = null;
        }
    }

    function inlineFormat(value) {

        return value
            .replace(/`([^`]+)`/g, "<code>$1</code>")
            .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
            .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "<em>$1</em>");
    }

    for (const line of lines) {

        const trimmed = line.trim();

        // CODE BLOCK
        if (trimmed.startsWith("```")) {

            closeList();

            if (!inCodeBlock) {
                inCodeBlock = true;
                codeContent = [];
            } else {
                html += `<pre><code>${codeContent.join("\n")}</code></pre>`;
                inCodeBlock = false;
            }

            continue;
        }

        if (inCodeBlock) {
            codeContent.push(line);
            continue;
        }

        // EMPTY LINE
        if (!trimmed) {
            closeList();
            continue;
        }

        // HEADINGS
        if (/^###\s/.test(trimmed)) {
            closeList();

            html += `<h4>${inlineFormat(trimmed.replace(/^###\s/, ""))}</h4>`;
            continue;
        }

        if (/^##\s/.test(trimmed)) {
            closeList();

            html += `<h3>${inlineFormat(trimmed.replace(/^##\s/, ""))}</h3>`;
            continue;
        }

        if (/^#\s/.test(trimmed)) {
            closeList();

            html += `<h2>${inlineFormat(trimmed.replace(/^#\s/, ""))}</h2>`;
            continue;
        }

        // HORIZONTAL DIVIDER
        if (/^---+$/.test(trimmed)) {
            closeList();

            html += "<hr>";
            continue;
        }

        // BULLET LIST
        if (/^[-*]\s/.test(trimmed)) {

            if (listType !== "ul") {
                closeList();

                html += "<ul>";
                listType = "ul";
            }

            html += `<li>${inlineFormat(trimmed.replace(/^[-*]\s/, ""))}</li>`;
            continue;
        }

        // NUMBERED LIST
        if (/^\d+[.)]\s/.test(trimmed)) {

            if (listType !== "ol") {
                closeList();

                html += "<ol>";
                listType = "ol";
            }

            html += `<li>${inlineFormat(trimmed.replace(/^\d+[.)]\s/, ""))}</li>`;
            continue;
        }

        // NORMAL PARAGRAPH
        closeList();

        html += `<p>${inlineFormat(trimmed)}</p>`;
    }

    closeList();

    if (inCodeBlock) {
        html += `<pre><code>${codeContent.join("\n")}</code></pre>`;
    }

    return html;
}

// ==========================================
// ADD CHAT MESSAGE
// ==========================================

function addMessage(message, sender) {

    const messageElement = document.createElement("div");

    messageElement.className =
        sender === "user"
            ? "message user-message"
            : "message assistant-message";

    // AVATAR
    const avatar = document.createElement("div");

    avatar.className =
        sender === "user"
            ? "message-avatar user-message-avatar"
            : "message-avatar";

    avatar.textContent = sender === "user" ? "👤" : "✦";

    // MESSAGE CONTENT WRAPPER
    const messageContent = document.createElement("div");

    messageContent.className = "message-content";

    // SENDER NAME
    const label = document.createElement("strong");

    label.textContent =
        sender === "user" ? "You" : "CareerPilot AI";

    // MESSAGE BODY
    const content = document.createElement("div");

    content.className = "message-body";

    if (sender === "assistant") {

        content.innerHTML = formatMarkdown(message);

    } else {

        const paragraph = document.createElement("p");

        paragraph.textContent = message;

        content.appendChild(paragraph);
    }

    messageContent.appendChild(label);
    messageContent.appendChild(content);

    messageElement.appendChild(avatar);
    messageElement.appendChild(messageContent);

    chatMessages.appendChild(messageElement);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return messageElement;
}

// ==========================================
// TYPING ANIMATION
// ==========================================

function showTyping() {

    removeTyping();

    const typing = document.createElement("div");

    typing.id = "typingIndicator";
    typing.className = "typing-message";

    typing.innerHTML = `
        <div class="message-avatar">✦</div>

        <div class="typing-content">
            <strong>CareerPilot AI</strong>

            <div class="typing-animation">
                <span>Thinking</span>
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
            </div>
        </div>
    `;

    chatMessages.appendChild(typing);

    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function removeTyping() {

    const typing = document.getElementById("typingIndicator");

    if (typing) {
        typing.remove();
    }
}

// ==========================================
// ENABLE / DISABLE CHAT CONTROLS
// ==========================================

function setLoading(loading) {

    isSending = loading;

    sendButton.disabled = loading;
    messageInput.disabled = loading;

    suggestionButtons.forEach(button => {
        button.disabled = loading;
    });

    if (clearChatButton) {
        clearChatButton.disabled = loading;
    }

    sendButton.innerHTML = loading
        ? `Thinking <span>...</span>`
        : `Send <span>↑</span>`;
}

// ==========================================
// SEND MESSAGE TO GEMINI BACKEND
// ==========================================

async function sendMessage(message) {

    const cleanMessage = message.trim();

    if (!cleanMessage || isSending) {
        return;
    }

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    setLoading(true);

    addMessage(cleanMessage, "user");

    messageInput.value = "";

    showTyping();

    try {

        const response = await fetch(API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },

            body: JSON.stringify({
                message: cleanMessage
            })
        });

        const data = await response.json();

        removeTyping();

        // SESSION EXPIRED
        if (response.status === 401) {

            sessionStorage.removeItem("careerpilot_token");

            window.location.href = "login.html";

            return;
        }

        // API ERROR
        if (!response.ok) {

            throw new Error(
                data.detail || "Unable to generate an AI response."
            );
        }

        // EMPTY RESPONSE
        if (!data.response || !String(data.response).trim()) {

            throw new Error(
                "AI Mentor returned an empty response."
            );
        }

        // DISPLAY GEMINI RESPONSE
        addMessage(data.response, "assistant");

    } catch (error) {

        removeTyping();

        console.error("AI Mentor Error:", error);

        addMessage(
            error.message || "Something went wrong. Please try again.",
            "assistant"
        );

    } finally {

        setLoading(false);

        messageInput.focus();
    }
}

// ==========================================
// CHAT FORM SUBMISSION
// ==========================================

if (chatForm) {

    chatForm.addEventListener("submit", function(event) {

        event.preventDefault();

        sendMessage(messageInput.value);

    });
}

// ==========================================
// SUGGESTED QUESTIONS
// ==========================================

suggestionButtons.forEach(button => {

    button.addEventListener("click", function() {

        const question = this.dataset.question;

        if (question) {
            sendMessage(question);
        }

    });

});

// ==========================================
// NEW CHAT / CLEAR CHAT
// ==========================================

function resetChat(event) {

    if (event) {
        event.preventDefault();
    }

    // Do not reset while Gemini is responding
    if (isSending) {
        return;
    }

    // Remove all previous messages
    chatMessages.replaceChildren();

    // Restore the original welcome message
    addMessage(
        `👋 Hello! Welcome to your AI Career Mentor.

I'm here to help you discover career opportunities, improve your skills, prepare for interviews and build your professional future.

**What would you like help with today?**`,
        "assistant"
    );

    // Clear the input
    messageInput.value = "";

    // Reset scroll position
    chatMessages.scrollTop = 0;

    // Focus input
    messageInput.focus();

    console.log("New chat started successfully.");
}

// New Chat button click
if (clearChatButton) {

    clearChatButton.type = "button";

    clearChatButton.addEventListener("click", resetChat);

}

// ==========================================
// LOGOUT
// ==========================================

if (logoutButton) {

    logoutButton.addEventListener("click", function() {

        sessionStorage.removeItem("careerpilot_token");
        sessionStorage.removeItem("careerpilot_user");

        window.location.href = "login.html";

    });

}

// ==========================================
// MOBILE SIDEBAR
// ==========================================

function closeSidebar() {

    if (sidebar) {
        sidebar.classList.remove("active");
    }

    if (sidebarOverlay) {
        sidebarOverlay.classList.remove("active");
    }

}

if (menuToggle) {

    menuToggle.addEventListener("click", function() {

        if (sidebar) {
            sidebar.classList.toggle("active");
        }

        if (sidebarOverlay) {
            sidebarOverlay.classList.toggle("active");
        }

    });

}

if (sidebarOverlay) {

    sidebarOverlay.addEventListener("click", closeSidebar);

}

// ==========================================
// INITIAL FOCUS
// ==========================================

if (messageInput) {
    messageInput.focus();
}
