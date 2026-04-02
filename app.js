const chatEl = document.getElementById("chat");
const inputEl = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const welcomeEl = document.getElementById("welcome");

let conversationHistory = [];
let isTyping = false;
let lastSent = 0;
const MAX_HISTORY = 12;

// ---------- INIT ----------
function init() {
  loadChat();

  sendBtn.addEventListener("click", sendMessage);

  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
}

// ---------- SEND ----------
async function sendMessage() {
  const text = inputEl.value.trim();

  if (!text || text.length > 500) return;
  if (isTyping) return;
  if (Date.now() - lastSent < 800) return;

  lastSent = Date.now();

  inputEl.value = "";
  isTyping = true;
  sendBtn.disabled = true;

  if (welcomeEl) welcomeEl.style.display = "none";

  addBubble("user", text);

  conversationHistory.push({ role: "user", content: text });
  trimHistory();
  saveChat();

  showTyping();

  try {
    const reply = await callAPI();
    removeTyping();
    addBubble("ai", reply);

    conversationHistory.push({ role: "assistant", content: reply });
    trimHistory();
    saveChat();
  } catch (err) {
    removeTyping();
    handleError(err);
  }

  isTyping = false;
  sendBtn.disabled = false;
}

// ---------- API ----------
async function callAPI() {
  const response = await fetch(CONFIG.API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: CONFIG.MODEL,
      messages: [
        { role: "system", content: CONFIG.SYSTEM_PROMPT },
        ...conversationHistory,
      ],
      max_tokens: CONFIG.MAX_TOKENS,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json();

  if (!data.choices || !data.choices.length) {
    throw new Error("Invalid API response");
  }

  return data.choices[0].message.content.trim();
}

// ---------- UI ----------
function addBubble(role, text) {
  const row = document.createElement("div");
  row.className = "message-row " + role;

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;

  row.appendChild(bubble);
  chatEl.appendChild(row);
  chatEl.scrollTop = chatEl.scrollHeight;
}

function showTyping() {
  const row = document.createElement("div");
  row.id = "typing";
  row.className = "message-row ai";
  row.innerHTML = `<div class="bubble">Typing...</div>`;
  chatEl.appendChild(row);
}

function removeTyping() {
  const el = document.getElementById("typing");
  if (el) el.remove();
}

function handleError(err) {
  let msg = "Something went wrong";

  if (err.message.includes("401")) msg = "Invalid API key";
  if (err.message.includes("429")) msg = "Too many requests";
  if (err.message.includes("500")) msg = "Server error";

  addBubble("ai", "⚠️ " + msg);
}

// ---------- STORAGE ----------
function saveChat() {
  localStorage.setItem("chat", JSON.stringify(conversationHistory));
}

function loadChat() {
  const saved = localStorage.getItem("chat");
  if (!saved) return;

  conversationHistory = JSON.parse(saved);

  conversationHistory.forEach((msg) => {
    addBubble(msg.role === "user" ? "user" : "ai", msg.content);
  });
}

function trimHistory() {
  if (conversationHistory.length > MAX_HISTORY) {
    conversationHistory.splice(0, conversationHistory.length - MAX_HISTORY);
  }
}

init();
      