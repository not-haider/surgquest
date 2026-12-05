const $ = (selector) => document.querySelector(selector);
const STORAGE_KEY = "surgquest.progress.v1";
const totalTopics = S.reduce((sum, specialty) => sum + specialty.t.length, 0);
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
const esc = (value) => String(value ?? "").replace(/[&<>\"]/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;",
}[char]));

let state = { topics: {}, challenges: [] };
let tab = "home";
let openSpecialty = -1;

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  if (saved && typeof saved === "object") {
    state.topics = saved.topics && typeof saved.topics === "object" ? saved.topics : {};
    state.challenges = Array.isArray(saved.challenges) ? saved.challenges : [];
  }
} catch {
  state = { topics: {}, challenges: [] };
}

function persist(message) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (message) toast(message);
    return true;
  } catch {
    toast("Could not save. Check your browser storage settings.");
    return false;
  }
}

function toast(message) {
  const element = document.createElement("div");
  element.className = "toast";
  element.textContent = message;
  document.body.appendChild(element);
  setTimeout(() => element.remove(), 2100);
}

const topicKey = (specialty, topic) => `${specialty}-${topic}`;
const isDone = (specialty, topic) => !!state.topics[topicKey(specialty, topic)]?.done_at;
const specialtyDone = (specialty) => S[specialty].t.filter((_, topic) => isDone(specialty, topic)).length;
const completedCount = () => Object.values(state.topics).filter((entry) => entry?.done_at).length;
const completedChallenges = () => state.challenges.filter((challenge) => challenge.done);
const xp = () => completedCount() * 10 + completedChallenges().reduce((sum, challenge) => sum + Number(challenge.xp || 0), 0);
const level = () => LV.reduce((current, entry, index) => (xp() >= entry[0] ? index : current), 0);
const bar = (percent, color) => `<div class="bar"><i style="width:${percent}%;background:${color}"></i></div>`;

function toggleTopic(specialty, topic) {
  const key = topicKey(specialty, topic);
  if (isDone(specialty, topic)) state.topics[key] = { ...state.topics[key], done_at: null };
  else state.topics[key] = { ...state.topics[key], done_at: today() };
  if (persist(isDone(specialty, topic) ? "+10 XP" : "Topic unchecked")) render();
}

function saveNote(specialty, topic, notes) {
  const key = topicKey(specialty, topic);
  state.topics[key] = { ...(state.topics[key] || {}), notes };
  persist("Note saved");
}

function addChallenge() {
  const title = $("#challenge-title").value.trim();
  const reward = Number($("#challenge-xp").value);
  const deadline = $("#challenge-deadline").value;
  if (!title || !Number.isInteger(reward) || reward < 1 || reward > 500 || !deadline) {
    toast("Add a title, a 1–500 XP reward, and a deadline");
    return;
  }
  state.challenges.unshift({
    id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    description: $("#challenge-description").value.trim(),
    xp: reward,
    deadline,
    done: false,
  });
  persist("Challenge added");
  render();
}

function completeChallenge(id) {
  const challenge = state.challenges.find((item) => item.id === id);
  if (!challenge || challenge.done || challenge.deadline < today()) return;
  challenge.done = true;
  persist(`+${challenge.xp} XP`);
  render();
}

function deleteChallenge(id) {
  state.challenges = state.challenges.filter((item) => item.id !== id);
  persist("Challenge deleted");
  render();
}

const badges = [
  ["🩺", "First Step", "Complete 1 topic", () => completedCount() >= 1],
  ["📘", "Getting Started", "Complete 5 topics", () => completedCount() >= 5],
  ["🔥", "Dedicated Student", "Complete 20 topics", () => completedCount() >= 20],
  ["🏆", "Goal Getter", "Complete 3 personal challenges", () => completedChallenges().length >= 3],
  ["🔪", "General Surgery Explorer", "10 General Surgery topics", () => specialtyDone(0) >= 10],
  ["🦴", "Orthopedics Enthusiast", "10 Orthopedics topics", () => specialtyDone(1) >= 10],
  ["💧", "Urology Specialist", "Complete all Urology topics", () => specialtyDone(2) === S[2].t.length],
  ["⭐", "Halfway There", "Complete 50% of the blueprint", () => completedCount() >= totalTopics / 2],
];

function homeView() {
  const done = completedCount();
  const percent = Math.round((done / totalTopics) * 100);
  const currentLevel = level();
  const nextLevel = LV[currentLevel + 1];
  const currentXP = LV[currentLevel][0];
  const levelPercent = nextLevel ? Math.round(((xp() - currentXP) / (nextLevel[0] - currentXP)) * 100) : 100;
  const active = state.challenges.filter((challenge) => !challenge.done && challenge.deadline >= today());

  return `<h1>${LV[currentLevel][1]}</h1>
    <p class="mu">Level ${currentLevel + 1} · ${xp()} XP${nextLevel ? ` · ${nextLevel[0] - xp()} to next level` : " · Max level"}</p>
    ${bar(levelPercent, "var(--p)")}
    <div class="card row"><div class="ring" style="background:conic-gradient(var(--g) ${percent}%,var(--ln) 0)"><b>${percent}%</b></div>
      <div style="flex:1;min-width:160px"><b>Blueprint progress</b><p class="mu">${done} complete · ${totalTopics - done} to go</p></div></div>
    <h2>By specialty</h2>
    ${S.map((specialty, index) => `<div class="card"><div class="row"><span>${specialty.n}</span><span class="mu">${specialtyDone(index)}/${specialty.t.length} · exam ${specialty.w}%</span></div>${bar(Math.round((specialtyDone(index) / specialty.t.length) * 100), specialty.c)}</div>`).join("")}
    <h2>Personal challenges</h2>
    ${active.length ? active.slice(0, 3).map((challenge) => `<div class="card"><b>${esc(challenge.title)}</b><span class="pill" style="background:var(--o)">+${challenge.xp} XP</span><p class="mu">Due ${esc(challenge.deadline)}</p></div>`).join("") : '<p class="mu">No open challenges. Add one in Challenges when you want a study goal.</p>'}`;
}

function blueprintView() {
  if (openSpecialty >= 0) {
    const specialty = S[openSpecialty];
    let lastGroup = "";
    return `<button class="btn gray" onclick="openSpecialty=-1;render()">Back to specialties</button>
      <h1 style="color:${specialty.c}">${specialty.n}</h1>
      <p class="mu">${specialty.w}% of the exam · ${specialtyDone(openSpecialty)}/${specialty.t.length} topics</p>
      ${bar(Math.round((specialtyDone(openSpecialty) / specialty.t.length) * 100), specialty.c)}
      <div class="card">${specialty.t.map((label, topic) => {
        const [group, title] = label.includes(" › ") ? label.split(" › ") : ["", label];
        let heading = "";
        if (group && group !== lastGroup) {
          heading = `<h2 style="margin:${lastGroup ? 16 : 0}px 0 0;font-size:15px;color:${specialty.c}">${esc(group)}</h2>`;
          lastGroup = group;
        }
        const key = topicKey(openSpecialty, topic);
        const item = state.topics[key];
        return `${heading}<div class="t"><input type="checkbox" ${isDone(openSpecialty, topic) ? "checked" : ""} onchange="toggleTopic(${openSpecialty},${topic})" aria-label="${esc(title)}"><div style="flex:1"><div>${esc(title)}</div>${item?.done_at ? `<span class="mu">Done ${esc(item.done_at)} · +10 XP</span>` : ""}<textarea rows="1" placeholder="Personal notes" onchange="saveNote(${openSpecialty},${topic},this.value)">${esc(item?.notes || "")}</textarea></div></div>`;
      }).join("")}</div>`;
  }

  return `<h1>Surgical Blueprint</h1><p class="mu">Exam 2024–2025 · ${totalTopics} topics</p>
    <div class="grid" style="margin-top:12px">${S.map((specialty, index) => {
      const percent = Math.round((specialtyDone(index) / specialty.t.length) * 100);
      return `<button class="card specialty-card" style="border-color:${specialty.c}" onclick="openSpecialty=${index};render()"><b>${specialty.n}</b><p class="mu">Exam weight ${specialty.w}%</p><p class="mu">${specialtyDone(index)}/${specialty.t.length} · ${percent}%</p>${bar(percent, specialty.c)}</button>`;
    }).join("")}</div>`;
}

function challengesView() {
  const list = state.challenges.map((challenge) => {
    const expired = !challenge.done && challenge.deadline < today();
    const status = challenge.done ? "Completed" : expired ? "Expired" : "Open";
    const color = challenge.done ? "var(--g)" : expired ? "#aaa" : "var(--b)";
    return `<div class="card"><div class="row"><b>${esc(challenge.title)}</b><span class="pill" style="background:${color}">${status}</span></div>
      ${challenge.description ? `<p class="mu">${esc(challenge.description)}</p>` : ""}<p class="mu">+${Number(challenge.xp)} XP · due ${esc(challenge.deadline)}</p>
      ${!challenge.done && !expired ? `<button class="btn" style="margin-top:8px" onclick="completeChallenge('${esc(challenge.id)}')">Mark complete</button>` : ""}
      <button class="btn gray" style="margin:8px 0 0 8px" onclick="deleteChallenge('${esc(challenge.id)}')">Delete</button></div>`;
  }).join("");

  return `<h1>Challenges</h1><p class="mu">Create personal study goals. Completing each goal awards XP once.</p>
    <div class="card"><b>New study goal</b><input id="challenge-title" placeholder="Title" maxlength="100">
      <input id="challenge-description" placeholder="Description (optional)" maxlength="240">
      <input id="challenge-xp" type="number" min="1" max="500" placeholder="XP reward">
      <input id="challenge-deadline" type="date" min="${today()}">
      <button class="btn" style="margin-top:10px" onclick="addChallenge()">Add goal</button></div>
    ${list || '<p class="mu" style="margin-top:16px">No personal challenges yet.</p>'}`;
}

function badgesView() {
  return `<h1>Badges</h1><p class="mu">Earn badges as you work through the blueprint and your study goals.</p>
    <div class="grid" style="margin-top:12px">${badges.map((badge) => {
      const earned = badge[3]();
      return `<div class="card badge ${earned ? "" : "lock"}"><span>${badge[0]}</span><b>${badge[1]}</b><p class="mu">${badge[2]}</p></div>`;
    }).join("")}</div>`;
}

const tabs = [
  ["home", "🏠", "Home", homeView],
  ["blueprint", "📋", "Blueprint", blueprintView],
  ["challenges", "🎯", "Challenges", challengesView],
  ["badges", "🎖️", "Badges", badgesView],
];

function render() {
  $("#nav").innerHTML = tabs.map(([id, icon, label]) => `<button class="${tab === id ? "on" : ""}" onclick="tab='${id}';openSpecialty=-1;render();scrollTo(0,0)"><b>${icon}</b>${label}</button>`).join("");
  $("#app").innerHTML = `<div class="top"><span class="logo">SURGQUEST</span><span class="mu">Saved on this device</span></div>${tabs.find(([id]) => id === tab)[3]()}`;
}

render();
