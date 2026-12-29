(() => {
  "use strict";

  const API_ORIGIN = (window.JOURNAL_API_ORIGIN || "").replace(/\/+$/, "");
  const API_BASE = `${API_ORIGIN}/journal`;
  const HEALTH_URL = `${API_ORIGIN}/health-check`;

  const state = {
    entries: [],
    activeId: null, // null means composing a new unsaved entry
    isComposingNew: false,
    isDirty: false,
    isSaving: false,
    query: "",
    pendingAction: null,
    lastSavedSnapshot: { title: "", content: "" },
  };

  const els = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    mobileMenuBtn: document.getElementById("mobileMenuBtn"),
    newEntryBtn: document.getElementById("newEntryBtn"),
    emptyNewBtn: document.getElementById("emptyNewBtn"),
    searchInput: document.getElementById("searchInput"),
    searchKeycap: document.getElementById("searchKeycap"),
    entryList: document.getElementById("entryList"),
    statusDot: document.getElementById("statusDot"),
    statusLabel: document.getElementById("statusLabel"),
    entryCount: document.getElementById("entryCount"),
    saveState: document.getElementById("saveState"),
    wordCount: document.getElementById("wordCount"),
    deleteBtn: document.getElementById("deleteBtn"),
    saveBtn: document.getElementById("saveBtn"),
    saveKeycap: document.getElementById("saveKeycap"),
    editorActions: document.getElementById("editorActions"),
    errorBanner: document.getElementById("errorBanner"),
    errorBannerText: document.getElementById("errorBannerText"),
    dismissErrorBtn: document.getElementById("dismissErrorBtn"),
    emptyState: document.getElementById("emptyState"),
    emptyTitle: document.getElementById("emptyTitle"),
    emptyDesc: document.getElementById("emptyDesc"),
    editorSurface: document.getElementById("editorSurface"),
    entryForm: document.getElementById("entryForm"),
    entryDate: document.getElementById("entryDate"),
    entryIdBtn: document.getElementById("entryIdBtn"),
    entryIdLabel: document.getElementById("entryIdLabel"),
    titleInput: document.getElementById("titleInput"),
    contentInput: document.getElementById("contentInput"),
    deleteModal: document.getElementById("deleteModal"),
    deleteModalBody: document.getElementById("deleteModalBody"),
    cancelDeleteBtn: document.getElementById("cancelDeleteBtn"),
    confirmDeleteBtn: document.getElementById("confirmDeleteBtn"),
    unsavedModal: document.getElementById("unsavedModal"),
    discardChangesBtn: document.getElementById("discardChangesBtn"),
    saveAndContinueBtn: document.getElementById("saveAndContinueBtn"),
  };

  const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
  els.saveKeycap.textContent = isMac ? "⌘S" : "Ctrl+S";

  // Date helpers
  const monthFmt = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
  const shortDateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  const fullDateFmt = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const timeFmt = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  function parseDate(value) {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function formatFullDate(value) {
    const d = parseDate(value);
    if (!d) return "Undated entry";
    return `${fullDateFmt.format(d)} · ${timeFmt.format(d)}`;
  }

  function formatShortDate(value) {
    const d = parseDate(value);
    return d ? shortDateFmt.format(d) : "";
  }

  function sortNewestFirst(entries) {
    return [...entries].sort((a, b) => {
      const ta = parseDate(a.date)?.getTime() || 0;
      const tb = parseDate(b.date)?.getTime() || 0;
      return tb - ta;
    });
  }

  function autoResize(el) {
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }

  function updateWordCount() {
    const text = els.contentInput.value.trim();
    const words = text ? text.split(/\s+/).length : 0;
    els.wordCount.textContent = words === 1 ? "1 word" : `${words} words`;
  }

  function setSaveState(text, kind = "") {
    els.saveState.textContent = text;
    els.saveState.className = "save-state";
    if (kind) els.saveState.classList.add(kind);
  }

  function showError(message) {
    els.errorBannerText.textContent = message;
    els.errorBanner.hidden = false;
  }

  function clearError() {
    els.errorBanner.hidden = true;
    els.errorBannerText.textContent = "";
  }

  function setSidebarOpen(open) {
    els.sidebar.classList.toggle("is-open", open);
    els.sidebarBackdrop.hidden = !open;
  }

  function updateDirtyFlag() {
    const dirty =
      els.titleInput.value !== state.lastSavedSnapshot.title ||
      els.contentInput.value !== state.lastSavedSnapshot.content;
    state.isDirty = dirty;
    if (state.isSaving) return;
    if (dirty) {
      setSaveState("Unsaved changes", "is-dirty");
    } else if (state.activeId) {
      setSaveState("Saved");
    } else if (state.isComposingNew) {
      setSaveState("Draft");
    } else {
      setSaveState("Ready");
    }
  }

  function getFilteredEntries() {
    const q = state.query.trim().toLowerCase();
    if (!q) return state.entries;
    return state.entries.filter((entry) => {
      const title = (entry.title || "").toLowerCase();
      const content = (entry.content || "").toLowerCase();
      return title.includes(q) || content.includes(q);
    });
  }

  function renderSidebar() {
    const total = state.entries.length;
    els.entryCount.textContent = total === 1 ? "1 entry" : `${total} entries`;

    const filtered = getFilteredEntries();
    els.entryList.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "list-empty";
      empty.textContent = state.query.trim()
        ? "No matching entries"
        : "No saved entries yet";
      els.entryList.appendChild(empty);
      return;
    }

    const groups = new Map();
    for (const entry of filtered) {
      const d = parseDate(entry.date);
      const label = d ? monthFmt.format(d) : "Earlier";
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(entry);
    }

    for (const [label, items] of groups.entries()) {
      const groupEl = document.createElement("div");
      groupEl.className = "entry-group";

      const heading = document.createElement("p");
      heading.className = "entry-group-label";
      heading.textContent = label;
      groupEl.appendChild(heading);

      for (const entry of items) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "entry-item";
        if (entry.id === state.activeId && !state.isComposingNew) {
          btn.classList.add("is-active");
          btn.setAttribute("aria-current", "true");
        }
        btn.dataset.id = entry.id;

        const top = document.createElement("div");
        top.className = "entry-item-top";

        const title = document.createElement("span");
        title.className = "entry-item-title";
        title.textContent = entry.title?.trim() || "Untitled entry";

        const date = document.createElement("span");
        date.className = "entry-item-date";
        date.textContent = formatShortDate(entry.date);

        top.appendChild(title);
        top.appendChild(date);

        const preview = document.createElement("span");
        preview.className = "entry-item-preview";
        const snippet = (entry.content || "").replace(/\s+/g, " ").trim();
        preview.textContent = snippet || "Empty note";

        btn.appendChild(top);
        btn.appendChild(preview);
        btn.addEventListener("click", () => {
          requestAction(() => selectEntry(entry.id));
        });

        groupEl.appendChild(btn);
      }

      els.entryList.appendChild(groupEl);
    }
  }

  function renderMainPane() {
    const showEditor = state.isComposingNew || state.activeId !== null;
    els.emptyState.hidden = showEditor;
    els.editorSurface.hidden = !showEditor;
    els.editorActions.hidden = !showEditor;

    if (!showEditor) {
      setSaveState("Ready");
      return;
    }

    if (state.isComposingNew) {
      els.entryDate.textContent = `${fullDateFmt.format(new Date())} · Draft`;
      els.entryIdBtn.hidden = true;
      els.deleteBtn.hidden = true;
      els.titleInput.value = "";
      els.contentInput.value = "";
      state.lastSavedSnapshot = { title: "", content: "" };
      state.isDirty = false;
      setSaveState("Draft");
    } else {
      const entry = state.entries.find((item) => item.id === state.activeId);
      if (!entry) {
        state.activeId = null;
        renderMainPane();
        return;
      }
      els.entryDate.textContent = formatFullDate(entry.date);
      els.entryIdBtn.hidden = false;
      const shortId = entry.id.length > 8 ? `id ${entry.id.slice(-8)}` : `id ${entry.id}`;
      els.entryIdLabel.textContent = shortId;
      els.entryIdBtn.dataset.fullId = entry.id;
      els.deleteBtn.hidden = false;
      els.titleInput.value = entry.title || "";
      els.contentInput.value = entry.content || "";
      state.lastSavedSnapshot = {
        title: els.titleInput.value,
        content: els.contentInput.value,
      };
      state.isDirty = false;
      setSaveState("Saved");
    }

    updateWordCount();
    requestAnimationFrame(() => {
      autoResize(els.titleInput);
      autoResize(els.contentInput);
    });
  }

  function selectEntry(id) {
    state.activeId = id;
    state.isComposingNew = false;
    clearError();
    setSidebarOpen(false);
    renderSidebar();
    renderMainPane();
  }

  function startNewEntry() {
    state.activeId = null;
    state.isComposingNew = true;
    clearError();
    setSidebarOpen(false);
    renderSidebar();
    renderMainPane();
    els.titleInput.focus();
  }

  function requestAction(action) {
    if (!state.isDirty) {
      action();
      return;
    }
    state.pendingAction = action;
    els.unsavedModal.hidden = false;
    els.saveAndContinueBtn.focus();
  }

  async function checkHealth() {
    try {
      const res = await fetch(HEALTH_URL, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      els.statusDot.className = "status-dot is-ok";
      els.statusLabel.textContent = "Server online";
    } catch {
      els.statusDot.className = "status-dot is-err";
      els.statusLabel.textContent = "Offline";
    }
  }

  async function loadEntries() {
    clearError();
    try {
      const res = await fetch(API_BASE, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.entries = sortNewestFirst(Array.isArray(data) ? data : []);
      if (state.entries.length > 0) {
        state.activeId = state.entries[0].id;
        state.isComposingNew = false;
      } else {
        state.activeId = null;
        state.isComposingNew = false;
      }
      renderSidebar();
      renderMainPane();
    } catch (err) {
      const isRemoteUnconfigured =
        !API_ORIGIN && !["localhost", "127.0.0.1"].includes(window.location.hostname);
      showError(
        isRemoteUnconfigured
          ? "Backend URL is not configured. Set window.JOURNAL_API_ORIGIN in src/main/resources/static/config.js to your deployed Spring Boot URL."
          : "Could not load entries from the server. Check that Spring Boot and MongoDB are running."
      );
      els.entryList.innerHTML = `<div class="list-empty">Unable to reach /journal</div>`;
      state.activeId = null;
      state.isComposingNew = false;
      renderMainPane();
    }
  }

  async function saveCurrentEntry() {
    if (state.isSaving) return false;
    if (!state.isComposingNew && !state.activeId) return false;

    const title = els.titleInput.value.trim();
    const content = els.contentInput.value.trim();

    if (!title && !content) {
      showError("Add a title or some text before saving.");
      els.titleInput.focus();
      return false;
    }

    clearError();
    state.isSaving = true;
    els.saveBtn.disabled = true;
    setSaveState("Saving");

    const payload = { title: title || "Untitled entry", content };
    const isCreate = state.isComposingNew || !state.activeId;
    const url = isCreate ? API_BASE : `${API_BASE}/id/${encodeURIComponent(state.activeId)}`;
    const method = isCreate ? "POST" : "PUT";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const saved = await res.json();

      if (isCreate) {
        state.entries = sortNewestFirst([saved, ...state.entries.filter((e) => e.id !== saved.id)]);
        state.activeId = saved.id;
        state.isComposingNew = false;
      } else {
        state.entries = sortNewestFirst(
          state.entries.map((e) => (e.id === saved.id ? saved : e))
        );
      }

      els.titleInput.value = saved.title || "";
      els.contentInput.value = saved.content || "";
      state.lastSavedSnapshot = {
        title: els.titleInput.value,
        content: els.contentInput.value,
      };
      state.isDirty = false;
      els.entryDate.textContent = formatFullDate(saved.date);
      els.entryIdBtn.hidden = false;
      els.entryIdLabel.textContent = saved.id.length > 8 ? `id ${saved.id.slice(-8)}` : `id ${saved.id}`;
      els.entryIdBtn.dataset.fullId = saved.id;
      els.deleteBtn.hidden = false;

      renderSidebar();
      setSaveState("Saved", "is-saved");
      autoResize(els.titleInput);
      autoResize(els.contentInput);
      return true;
    } catch {
      setSaveState("Save failed", "is-err");
      showError("Could not save the entry. Your text is still in the editor.");
      return false;
    } finally {
      state.isSaving = false;
      els.saveBtn.disabled = false;
    }
  }

  function openDeleteModal() {
    if (!state.activeId) return;
    const entry = state.entries.find((e) => e.id === state.activeId);
    const name = entry?.title?.trim() || "this entry";
    els.deleteModalBody.textContent = `"${name}" will be removed permanently from MongoDB.`;
    els.deleteModal.hidden = false;
    els.confirmDeleteBtn.focus();
  }

  async function confirmDelete() {
    if (!state.activeId) return;
    const id = state.activeId;
    els.confirmDeleteBtn.disabled = true;
    clearError();

    try {
      const res = await fetch(`${API_BASE}/id/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 204) throw new Error(`HTTP ${res.status}`);
      state.entries = state.entries.filter((e) => e.id !== id);
      els.deleteModal.hidden = true;
      state.isDirty = false;
      if (state.entries.length > 0) {
        state.activeId = state.entries[0].id;
      } else {
        state.activeId = null;
      }
      state.isComposingNew = false;
      renderSidebar();
      renderMainPane();
    } catch {
      els.deleteModal.hidden = true;
      showError("Could not delete the entry. Please try again.");
    } finally {
      els.confirmDeleteBtn.disabled = false;
    }
  }

  // Event bindings
  els.newEntryBtn.addEventListener("click", () => requestAction(startNewEntry));
  els.emptyNewBtn.addEventListener("click", startNewEntry);
  els.saveBtn.addEventListener("click", () => saveCurrentEntry());
  els.deleteBtn.addEventListener("click", openDeleteModal);
  els.dismissErrorBtn.addEventListener("click", clearError);

  els.mobileMenuBtn.addEventListener("click", () => setSidebarOpen(true));
  els.sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));

  els.searchInput.addEventListener("input", (e) => {
    state.query = e.target.value;
    els.searchKeycap.hidden = state.query.length > 0;
    renderSidebar();
  });

  els.titleInput.addEventListener("input", () => {
    autoResize(els.titleInput);
    updateDirtyFlag();
  });

  els.titleInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      els.contentInput.focus();
    }
  });

  els.contentInput.addEventListener("input", () => {
    autoResize(els.contentInput);
    updateWordCount();
    updateDirtyFlag();
  });

  els.entryIdBtn.addEventListener("click", async () => {
    const fullId = els.entryIdBtn.dataset.fullId;
    if (!fullId || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(fullId);
      const prev = els.entryIdLabel.textContent;
      els.entryIdLabel.textContent = "Copied";
      setTimeout(() => {
        els.entryIdLabel.textContent = prev;
      }, 1200);
    } catch {
      // Clipboard unavailable in insecure contexts
    }
  });

  els.cancelDeleteBtn.addEventListener("click", () => {
    els.deleteModal.hidden = true;
  });
  els.confirmDeleteBtn.addEventListener("click", confirmDelete);
  els.deleteModal.addEventListener("click", (e) => {
    if (e.target === els.deleteModal) els.deleteModal.hidden = true;
  });

  els.discardChangesBtn.addEventListener("click", () => {
    const action = state.pendingAction;
    state.pendingAction = null;
    state.isDirty = false;
    els.unsavedModal.hidden = true;
    if (action) action();
  });

  els.saveAndContinueBtn.addEventListener("click", async () => {
    const ok = await saveCurrentEntry();
    if (!ok) {
      els.unsavedModal.hidden = true;
      state.pendingAction = null;
      return;
    }
    const action = state.pendingAction;
    state.pendingAction = null;
    els.unsavedModal.hidden = true;
    if (action) action();
  });

  els.unsavedModal.addEventListener("click", (e) => {
    if (e.target === els.unsavedModal) {
      els.unsavedModal.hidden = true;
      state.pendingAction = null;
    }
  });

  window.addEventListener("beforeunload", (e) => {
    if (state.isDirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      saveCurrentEntry();
      return;
    }

    if (e.key === "Escape") {
      if (!els.deleteModal.hidden) {
        els.deleteModal.hidden = true;
        return;
      }
      if (!els.unsavedModal.hidden) {
        els.unsavedModal.hidden = true;
        state.pendingAction = null;
        return;
      }
      if (document.activeElement === els.searchInput) {
        els.searchInput.blur();
        return;
      }
      setSidebarOpen(false);
      return;
    }

    const tag = document.activeElement?.tagName;
    const isTyping = tag === "INPUT" || tag === "TEXTAREA" || document.activeElement?.isContentEditable;
    if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === "/") {
      e.preventDefault();
      els.searchInput.focus();
    } else if (e.key.toLowerCase() === "n") {
      e.preventDefault();
      requestAction(startNewEntry);
    }
  });

  window.addEventListener("resize", () => {
    if (!els.editorSurface.hidden) {
      autoResize(els.titleInput);
      autoResize(els.contentInput);
    }
  });

  // Boot
  checkHealth();
  loadEntries();
})();
