"use strict";

const demoDate = "2026-10-27";
const visitDuration = 45;
const caregivers = ["Alex", "Jason"];
const walkTime = "15:00";

const documents = [
  {
    name: "Clinic instructions",
    category: "Appointment",
    shared: "Alex · October 26",
    heading: "Community clinic",
    text: "Sample appointment paperwork for Maria’s clinic visit.",
  },
  {
    name: "Prescription",
    category: "Medication",
    shared: "Jason · October 22",
    heading: "Medication record",
    text: "This is a fictional document for the Circle demo.",
  },
  {
    name: "Care contacts",
    category: "Contacts",
    shared: "Maria · October 20",
    heading: "Maria’s care circle",
    text: "Alex · Caregiver\nJason · Caregiver\nMaria · Care recipient",
  },
];

let visit = { date: demoDate, time: "10:00" };
let previousVisit = null;
let calendarDate = demoDate;
let calendarStatus = "";
let visitSource = "calendar";
let noteSource = "messages";
let notes = [
  {
    id: 1,
    author: "Jason",
    time: "8:30 AM",
    text: "Breakfast went well. Maria would like a walk before 3 PM.",
    followUp: "Alex",
  },
  {
    id: 2,
    author: "Alex",
    time: "Yesterday",
    text: "Clinic paperwork is ready in Documents.",
    followUp: "",
  },
];
let noteDraft = null;
let activeNote = null;
let noteConfirmation = "";
let activeDocument = null;
let documentSource = "documents";
let walkSource = "home";
let currentView = "home";

const main = document.querySelector("#main-content");
const tabs = document.querySelectorAll(".tab");

const fullDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC", weekday: "long", month: "long", day: "numeric",
});
const weekday = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short" });
const timeOfDay = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC", hour: "numeric", minute: "2-digit",
});

function escapeHtml(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value).replace(/[&<>"']/g, character => entities[character]);
}

function displayDate(date) {
  return fullDate.format(new Date(`${date}T00:00:00Z`));
}

function visitStart() {
  return new Date(`${visit.date}T${visit.time}:00Z`);
}

function visitTimeRange() {
  const start = visitStart();
  const end = new Date(start.getTime() + visitDuration * 60_000);
  return timeOfDay.formatRange(start, end);
}

function button(label, action, style = "primary", value = "") {
  const classes = {
    primary: "action",
    secondary: "action action--secondary",
    text: "text-action",
  };
  return `<button type="button" class="${classes[style]}" data-action="${action}"
    data-value="${escapeHtml(value)}">${escapeHtml(label)}</button>`;
}

function heading(title, subtitle, back = "") {
  return `<header class="screen-header">
    ${back ? button("← Back", back, "text") : '<p class="eyebrow">Circle / Maria’s care</p>'}
    <h1 tabindex="-1">${escapeHtml(title)}</h1>
    <p>${escapeHtml(subtitle)}</p>
  </header>`;
}

function card(title, content, highlight = false) {
  return `<article class="card${highlight ? " card--highlight" : ""}">
    <h2>${escapeHtml(title)}</h2>
    ${content}
  </article>`;
}

function success(title, message) {
  return card(`✓ ${title}`, `<p>${escapeHtml(message)}</p>`, true);
}

function visitCard(includeDate = false) {
  const time = timeOfDay.format(visitStart());
  const date = includeDate ? `<p>${displayDate(visit.date)}</p>` : "";
  return card(`${time} · Clinic visit`, `
    ${date}<p>Community clinic</p><p>Caregiver: Alex</p>
    ${button("View clinic visit details →", "open-visit", "text")}`);
}

function walkCard() {
  return card("Afternoon walk", `
    <p>3:00 PM · For Maria</p>
    ${button("View afternoon walk details →", "walk", "text")}`);
}

function homeView() {
  const latest = notes[0];
  const plansToday = visit.date === demoDate ? "2 plans" : "1 plan";
  const appointment = visitCard(visit.date !== demoDate);
  const appointmentFirst = `${visit.date}T${visit.time}` <= `${demoDate}T${walkTime}`;
  const upcoming = appointmentFirst ? appointment + walkCard() : walkCard() + appointment;
  return `${heading("A little care, together.", displayDate(demoDate))}
    <div class="stack">
      ${card("Maria’s care overview", `<p>Maria has ${plansToday} today and 1 care task remaining.</p>`, true)}
      <h2 class="section-label">Up next</h2>
      ${upcoming}
      ${card("Latest from Maria’s circle", `
        <p><strong>${escapeHtml(latest.author)} · ${escapeHtml(latest.time)}</strong></p>
        <p class="note-text">${escapeHtml(latest.text)}</p>
        ${button("View shift note →", "open-note", "text", latest.id)}`)}
      ${button("View Maria’s care tasks", "today", "secondary")}
    </div>`;
}

function weekStrip() {
  const start = new Date(`${calendarDate}T00:00:00Z`);
  const dayOfWeek = start.getUTCDay();
  const daysAfterMonday = (dayOfWeek + 6) % 7;
  start.setUTCDate(start.getUTCDate() - Math.min(daysAfterMonday, 4));
  const days = Array.from({ length: 5 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const key = date.toISOString().split("T")[0];
    return `<button type="button" class="day" data-action="select-day" data-value="${key}"
      aria-label="${fullDate.format(date)}" aria-pressed="${key === calendarDate}">
      <span>${weekday.format(date).slice(0, 1)}</span><strong>${date.getUTCDate()}</strong>
    </button>`;
  });
  return `<div class="week" role="group" aria-label="Choose a calendar day">${days.join("")}</div>`;
}

function calendarView() {
  const items = [];
  if (visit.date === calendarDate) items.push(visitCard());
  if (demoDate === calendarDate) items.push(walkCard());

  return `${heading("Calendar", "Everyone on the same page.")}
    <div class="stack">
      ${weekStrip()}
      ${calendarStatus ? success(calendarStatus, `Clinic visit · ${displayDate(visit.date)} at ${timeOfDay.format(visitStart())}`) : ""}
      <h2 class="calendar-heading">${displayDate(calendarDate)}</h2>
      ${items.length ? items.join("") : card("No plans for this day", "<p>Choose another date to see its plans.</p>")}
      ${visit.date !== calendarDate ? button("Go to clinic visit date", "visit-date", "secondary") : ""}
    </div>`;
}

function visitView() {
  return `${heading("Clinic visit", "Appointment details", "visit-back")}
    <div class="stack">
      ${card(displayDate(visit.date), `<p>${visitTimeRange()}</p><p>Community clinic</p>`, true)}
      ${card("Maria’s care team", "<p>Alex · Ride and appointment support</p><p>Maria · Attending</p>")}
      ${card("Before Maria’s visit", "<p>Clinic paperwork is in Documents.</p>")}
      ${button("Reschedule appointment", "reschedule")}
      ${button("View clinic paperwork", "open-document", "secondary", 0)}
    </div>`;
}

function rescheduleView() {
  return `${heading("Reschedule visit", "Choose a new date and time.", "visit")}
    <form id="reschedule-form" class="form-stack">
      ${card("Clinic visit", "<p>Community clinic</p><p>Caregiver: Alex</p>")}
      <label class="field">Date
        <input name="date" type="date" value="${visit.date}" required>
      </label>
      <label class="field">Time
        <input name="time" type="time" value="${visit.time}" required>
      </label>
      <button type="submit" class="action">Save changes</button>
      ${button("Cancel", "visit", "secondary")}
    </form>`;
}

function rescheduledView() {
  return `${heading("You’re all set.", "The new time is on Maria’s care calendar.", "calendar")}
    <div class="stack">
      ${success("Appointment updated", "The new time is saved in this demo.")}
      ${card("Clinic visit", `<p>${displayDate(visit.date)}</p><p>${visitTimeRange()}</p>
        <p>Community clinic</p><p>Caregiver: Alex</p>`)}
      ${button("Back to calendar", "calendar")}
      ${button("Undo reschedule", "undo-reschedule", "secondary")}
    </div>`;
}

function noteCard(note, showDetails = false) {
  const byline = caregivers.includes(note.author) ? `${note.author} · Caregiver` : note.author;
  return card(byline, `
    <p>${escapeHtml(note.time)}</p>
    <p class="note-text">${escapeHtml(note.text)}</p>
    ${note.followUp ? `<p>Follow-up: ${escapeHtml(note.followUp)}</p>` : ""}
    ${showDetails ? button("View shift note →", "open-note", "text", note.id) : ""}`);
}

function messagesView() {
  return `${heading("Messages", "Maria’s circle · 3 members")}
    <div class="stack">
      ${card("Maria’s care contacts", `
        <p><strong>Alex</strong> · Caregiver</p>
        <p><strong>Jason</strong> · Caregiver</p>
        <p><strong>Maria</strong> · Care recipient</p>`)}
      <h2 class="section-label">Shift notes</h2>
      ${notes.map(note => noteCard(note, true)).join("")}
      ${button("+ Write a shift note", "new-note")}
    </div>`;
}

function noteAudience() {
  return card("Shared with Maria’s circle", "<p>Maria, Alex and Jason are the intended readers.</p>");
}

function noteFormView() {
  const title = noteDraft.id === null ? "New shift note" : "Edit shift note";
  return `${heading(title, "A clear handoff for the next person.", "messages")}
    <form id="note-form" class="form-stack">
      <label class="field">What should the circle know?
        <textarea name="note" rows="4" required
          placeholder="e.g., Maria finished her garden walk early and enjoyed it.">${escapeHtml(noteDraft.text)}</textarea>
      </label>
      <label class="field">Follow-up for
        <select name="followUp" required>
          ${caregivers.map(name => `<option value="${name}"${name === noteDraft.followUp ? " selected" : ""}>${name} · Caregiver</option>`).join("")}
        </select>
      </label>
      ${noteAudience()}
      <button type="submit" class="action">Preview shift note</button>
      ${button("Cancel", "messages", "secondary")}
    </form>`;
}

function notePreviewView() {
  const editing = noteDraft.id !== null;
  return `${heading(editing ? "Edit shift note" : "New shift note", "Review your update.", "write-note")}
    <div class="stack">
      ${card("What should the circle know?", `<p class="note-text">${escapeHtml(noteDraft.text)}</p>`)}
      ${card("Follow-up for", `<p>${escapeHtml(noteDraft.followUp)} · Caregiver</p>`)}
      ${noteAudience()}
      ${button(editing ? "Save note changes" : "Post shift note", "post-note")}
      ${button("Cancel", "messages", "secondary")}
    </div>`;
}

function notePostedView() {
  return `${heading("Messages", "Your shift note is saved.", "messages")}
    <div class="stack">
      ${success(noteConfirmation, "You can find it in the Shift Notes feed.")}
      ${noteCard(activeNote)}
      ${button("Edit note", "edit-note", "secondary")}
      ${button("Back to shift notes", "messages")}
    </div>`;
}

function noteView() {
  return `${heading("Shift note", "Update from Maria’s circle", "note-back")}
    <div class="stack">
      ${noteCard(activeNote)}
      ${activeNote.author === "You" ? button("Edit note", "edit-note", "secondary") : ""}
    </div>`;
}

function documentsView() {
  return `${heading("Documents", "Sample care documents")}
    <div class="stack">
      ${documents.map((document, index) => card(`${document.name}.pdf`, `
        <p>${document.category}</p><p>Shared by ${document.shared}</p>
        ${button(`View ${document.name.toLowerCase()} →`, "open-document", "text", index)}`)).join("")}
    </div>`;
}

function documentView() {
  return `${heading(activeDocument.name, `Shared by ${activeDocument.shared}`, "document-back")}
    <div class="stack">
      ${card(activeDocument.heading, `<p class="note-text">${activeDocument.text}</p>`)}
      ${button("Back to documents", "documents")}
    </div>`;
}

function settingsView() {
  return `${heading("Settings", "Maria’s care circle")}
    <div class="stack">
      ${card("Reading preferences", "<p>Text size: Standard</p><p>Contrast: Standard</p>")}
      ${card("Maria’s care circle", "<p>Maria · Alex · Jason</p>")}
      ${button("Back to Home", "home", "secondary")}
    </div>`;
}

function todayView() {
  return `${heading("Maria’s care tasks", displayDate(demoDate), "home")}
    <div class="stack">
      ${card("1 of 2 tasks complete", "<p>Afternoon walk is still to do.</p>", true)}
      ${walkCard()}
      ${card("✓ Morning check-in", "<p>Completed at 8:30 AM by Jason.</p>")}
    </div>`;
}

function walkView() {
  return `${heading("Afternoon walk", "Today at 3:00 PM", "walk-back")}
    <div class="stack">${card("Care activity for Maria", "<p>A short walk in the garden.</p>", true)}</div>`;
}

const views = {
  home: { tab: "home", content: homeView },
  calendar: { tab: "calendar", content: calendarView },
  visit: { tab: "calendar", content: visitView },
  reschedule: { tab: "calendar", content: rescheduleView },
  rescheduled: { tab: "calendar", content: rescheduledView },
  messages: { tab: "messages", content: messagesView },
  "write-note": { tab: "messages", content: noteFormView },
  "note-preview": { tab: "messages", content: notePreviewView },
  "note-posted": { tab: "messages", content: notePostedView },
  note: { tab: "messages", content: noteView },
  documents: { tab: "documents", content: documentsView },
  document: { tab: "documents", content: documentView },
  settings: { tab: "settings", content: settingsView },
  today: { tab: "home", content: todayView },
  walk: { get tab() { return views[walkSource].tab; }, content: walkView },
};

function show(view, focusHeading = true) {
  currentView = view;
  const { tab, content } = views[view];
  main.innerHTML = content();
  main.scrollTop = 0;

  for (const tabButton of tabs) {
    if (tabButton.dataset.action === tab) {
      tabButton.setAttribute("aria-current", "page");
    } else {
      tabButton.removeAttribute("aria-current");
    }
  }

  if (focusHeading) main.querySelector("h1").focus({ preventScroll: true });
}

function selectDay(date) {
  calendarDate = date;
  calendarStatus = "";
  const scrollTop = main.scrollTop;
  show("calendar", false);
  main.scrollTop = scrollTop;
  main.querySelector('.day[aria-pressed="true"]').focus({ preventScroll: true });
}

function saveReschedule(form) {
  const { date, time } = form.elements;
  if (!Number.isFinite(Date.parse(`${date.value}T${time.value}:00Z`))) {
    date.setCustomValidity("Choose a valid date for the clinic visit.");
    date.reportValidity();
    return;
  }

  if (date.value === visit.date && time.value === visit.time) {
    time.setCustomValidity("Choose a different date or time for the clinic visit.");
    time.reportValidity();
    return;
  }

  previousVisit = visit;
  visit = { date: date.value, time: time.value };
  calendarDate = visit.date;
  calendarStatus = "Changes saved";
  show("rescheduled");
}

function previewNote(form) {
  const text = form.elements.note.value.trim();
  if (!text) {
    form.elements.note.setCustomValidity("Write a shift note before previewing it.");
    form.elements.note.reportValidity();
    return;
  }
  noteDraft = { ...noteDraft, text, followUp: form.elements.followUp.value };
  show("note-preview");
}

function postNote() {
  if (noteDraft.id === null) {
    activeNote = { ...noteDraft, id: notes.length + 1, author: "You", time: "Just now" };
    notes = [activeNote, ...notes];
    noteConfirmation = "Shift note posted";
  } else {
    activeNote = { ...activeNote, ...noteDraft };
    notes = notes.map(note => note.id === activeNote.id ? activeNote : note);
    noteConfirmation = "Shift note updated";
  }

  noteDraft = null;
  show("note-posted");
}

const actions = {
  "open-visit": () => {
    visitSource = currentView;
    show("visit");
  },
  "visit-back": () => show(visitSource),
  "select-day": selectDay,
  "visit-date": () => selectDay(visit.date),
  "undo-reschedule": () => {
    visit = previousVisit;
    previousVisit = null;
    calendarDate = visit.date;
    calendarStatus = "Reschedule undone";
    show("calendar");
  },
  "new-note": () => {
    noteDraft = { id: null, text: "", followUp: caregivers[0] };
    show("write-note");
  },
  "post-note": postNote,
  "open-note": id => {
    noteSource = currentView;
    activeNote = notes.find(note => note.id === Number(id));
    show("note");
  },
  "note-back": () => show(noteSource),
  "edit-note": () => {
    const { id, text, followUp } = activeNote;
    noteDraft = { id, text, followUp };
    show("write-note");
  },
  "open-document": index => {
    documentSource = currentView;
    activeDocument = documents[Number(index)];
    show("document");
  },
  "document-back": () => show(documentSource),
  walk: () => {
    walkSource = currentView;
    show("walk");
  },
  "walk-back": () => show(walkSource),
};

document.querySelector(".app-shell").addEventListener("click", event => {
  const control = event.target.closest("button[data-action]");
  if (!control) return;

  const { action, value } = control.dataset;
  if (Object.hasOwn(actions, action)) {
    actions[action](value);
  } else if (Object.hasOwn(views, action)) {
    show(action);
  }
});

main.addEventListener("submit", event => {
  event.preventDefault();
  const form = event.target;
  if (form.id === "reschedule-form") saveReschedule(form);
  if (form.id === "note-form") previewNote(form);
});

main.addEventListener("input", event => {
  const form = event.target.form;
  if (form?.id === "reschedule-form") {
    form.elements.date.setCustomValidity("");
    form.elements.time.setCustomValidity("");
  }
  if (form?.id === "note-form" && event.target.name === "note") {
    event.target.setCustomValidity("");
  }
});

show("home", false);
