const STORAGE_KEY = "procv-studio-state-v1";
const MAX_HISTORY = 25;

export function createProfile(name = "My Resume") {
  const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return {
    id,
    name,
    meta: {
      template: "harvard",
      accent: "#3957d7",
      font: "Arial, sans-serif",
      fontSize: 10.5,
      paperSize: "A4",
      docLang: "en",
      lineHeight: 1.45,
      margin: 16,
      qrUrl: ""
    },
    sectionOrder: ["summary", "experience", "projects", "education", "skills", "certifications", "languages"],
    data: {
      name: "", title: "", email: "", phone: "", location: "", linkedin: "", website: "",
      summary: "", experience: "", education: "", skills: "", projects: "", certifications: "", languages: "",
      coverRecipient: "", coverCompany: "", coverText: "", references: ""
    }
  };
}

function initialState() {
  const profile = createProfile();
  return {
    activeProfileId: profile.id,
    profiles: { [profile.id]: profile },
    tracker: [],
    uiLang: "ar"
  };
}

function readStoredState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.profiles || !Object.keys(parsed.profiles).length) return initialState();
    for (const profile of Object.values(parsed.profiles)) {
      profile.meta = { ...createProfile().meta, ...(profile.meta || {}) };
      profile.data = { ...createProfile().data, ...(profile.data || {}) };
      profile.sectionOrder = Array.isArray(profile.sectionOrder) ? profile.sectionOrder : createProfile().sectionOrder;
    }
    return { ...initialState(), ...parsed };
  } catch (error) {
    console.error("Could not load ProCV Studio data.", error);
    return initialState();
  }
}

export const state = readStoredState();
export let activeDocType = "resume";
export let isAnonymized = false;
export let uiLang = state.uiLang === "en" ? "en" : "ar";
export const undoStack = [];
export const redoStack = [];
let saveTimer;
const listeners = new Set();

export function getActiveProfile() {
  return state.profiles[state.activeProfileId];
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notify() {
  listeners.forEach(listener => listener());
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    document.documentElement.dataset.saved = "true";
    const status = document.querySelector("#save-status span");
    if (status) status.textContent = document.documentElement.lang === "ar" ? "محفوظ على جهازك" : "Saved on this device";
  } catch (error) {
    console.error("Could not save ProCV Studio data.", error);
    document.documentElement.dataset.saved = "error";
    const status = document.querySelector("#save-status span");
    if (status) status.textContent = document.documentElement.lang === "ar" ? "تعذّر الحفظ على هذا الجهاز" : "Could not save on this device";
  }
}

export function scheduleSave() {
  document.documentElement.dataset.saved = "saving";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveState, 300);
}

export function snapshot() {
  undoStack.push(structuredClone(getActiveProfile()));
  if (undoStack.length > MAX_HISTORY) undoStack.shift();
  redoStack.length = 0;
}

export function updateProfile(mutator, { record = true } = {}) {
  if (record) snapshot();
  mutator(getActiveProfile());
  scheduleSave();
  notify();
}

export function undo() {
  if (!undoStack.length) return false;
  redoStack.push(structuredClone(getActiveProfile()));
  state.profiles[state.activeProfileId] = undoStack.pop();
  scheduleSave();
  notify();
  return true;
}

export function redo() {
  if (!redoStack.length) return false;
  undoStack.push(structuredClone(getActiveProfile()));
  state.profiles[state.activeProfileId] = redoStack.pop();
  scheduleSave();
  notify();
  return true;
}

export function setDocumentType(type) {
  activeDocType = type;
  notify();
}

export function setAnonymized(value) {
  isAnonymized = Boolean(value);
  notify();
}

export function setUiLanguage(language) {
  uiLang = language === "en" ? "en" : "ar";
  state.uiLang = uiLang;
  document.documentElement.lang = uiLang;
  document.documentElement.dir = uiLang === "ar" ? "rtl" : "ltr";
  scheduleSave();
}

export function addProfile() {
  const profile = createProfile(`Resume ${Object.keys(state.profiles).length + 1}`);
  state.profiles[profile.id] = profile;
  state.activeProfileId = profile.id;
  undoStack.length = 0;
  redoStack.length = 0;
  scheduleSave();
  notify();
}

export function switchProfile(id) {
  if (!state.profiles[id]) return;
  state.activeProfileId = id;
  undoStack.length = 0;
  redoStack.length = 0;
  scheduleSave();
  notify();
}
