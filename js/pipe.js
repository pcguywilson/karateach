import { fixture } from "./snapshot.js";

const urlInput = document.querySelector("#relayUrl");
const codeInput = document.querySelector("#code");
const statusLine = document.querySelector("#status");
const sendScreen = document.querySelector("#sendScreen");
const sendGreat = document.querySelector("#sendGreat");
const sendIdle = document.querySelector("#sendIdle");

const URL_KEY = "karateach-relay-url";
const CODE_KEY = "karateach-code";
const REV_KEY = "karateach-rev";

urlInput.value = localStorage.getItem(URL_KEY) || "https://karateach.karateach.workers.dev";
codeInput.value = localStorage.getItem(CODE_KEY) || "";

function nextRev() {
  const current = Number(localStorage.getItem(REV_KEY) || "0");
  const rev = Number.isInteger(current) && current >= 0 ? current + 1 : 1;
  localStorage.setItem(REV_KEY, String(rev));
  return rev;
}

function endpoint() {
  const base = urlInput.value.trim().replace(/\/+$/, "");
  const code = codeInput.value.trim().toUpperCase();
  localStorage.setItem(URL_KEY, base);
  localStorage.setItem(CODE_KEY, code);
  if (!base || !/^[A-Z0-9]{4,6}$/.test(code)) {
    throw new Error("Need a relay URL and a 4-6 character code");
  }
  return `${base}/rooms/${code}`;
}

async function post(snapshot) {
  statusLine.textContent = "Sending…";
  let target;
  try {
    target = endpoint();
  } catch (err) {
    statusLine.textContent = err.message;
    return;
  }
  try {
    const response = await fetch(target, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(snapshot),
    });
    const text = await response.text();
    statusLine.textContent = `${response.status} ${text}`.slice(0, 280);
  } catch (err) {
    statusLine.textContent = `Network error: ${err.message}`;
  }
}

sendScreen.addEventListener("click", () => {
  post({ ...fixture, choices: fixture.choices.map((c) => ({ ...c })), rev: nextRev() });
});

sendGreat.addEventListener("click", () => {
  post({
    ...fixture,
    choices: [],
    rev: nextRev(),
    screen: "tier",
    prompt: "",
    tier: "great",
    banner: "Great!",
  });
});

sendIdle.addEventListener("click", () => {
  post({
    ...fixture,
    choices: [],
    rev: nextRev(),
    screen: "idle",
    prompt: "",
    tier: null,
    banner: null,
  });
});
