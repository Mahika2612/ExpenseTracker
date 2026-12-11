const API_BASE_URL = "https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com";

const EXPENSE_CATEGORIES = ["Food", "Travel", "Bills", "Shopping", "Health", "Other"];
const INCOME_SOURCES = ["Salary", "Pocket Money", "Transfer", "Freelance", "Bonus", "Other"];
const CHART_COLORS = ["#0D6E5E", "#2563EB", "#D97706", "#DC2626", "#7C3AED", "#64748B"];

const CAT_SVGS = {
  Food: '<path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/>',
  Travel: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2"/><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/>',
  Bills: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  Shopping: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/>',
  Health: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
  Salary: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  "Pocket Money": '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M16 12h4"/>',
  Transfer: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  Freelance: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  Bonus: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
  Other: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
};

function getTodayISO() {
  return new Date().toISOString().split("T")[0];
}

function formatCurrency(val) {
  return `\u20B9 ${Math.abs(Number(val || 0)).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function showToast(el, msgEl, message, type = "success") {
  msgEl.textContent = message;
  el.className = `toast show ${type}`;
}

function hideToast(el) {
  el.className = "toast";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function setButtonLoading(btn, isLoading, loadingText, idleText) {
  if (!btn) return;
  if (isLoading) {
    btn.disabled = true;
    btn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>${escapeHtml(loadingText)}</span>`;
  } else {
    btn.disabled = false;
    btn.textContent = idleText;
  }
}

function emptyStateHtml({ title, subtitle, actionLabel = "", actionHref = "", actionId = "" }) {
  const actionHtml = actionLabel
    ? (actionHref
      ? `<a href="${escapeHtml(actionHref)}" class="btn btn-primary btn-sm">${escapeHtml(actionLabel)}</a>`
      : `<button ${actionId ? `id="${escapeHtml(actionId)}"` : ""} type="button" class="btn btn-secondary btn-sm">${escapeHtml(actionLabel)}</button>`)
    : "";
  return `
    <div class="empty-state-box">
      <div class="empty-state-svg" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="M3 10h18" />
          <path d="M8 15h4" />
        </svg>
      </div>
      <div class="empty-state-title">${escapeHtml(title)}</div>
      <div class="empty-state-sub">${escapeHtml(subtitle)}</div>
      ${actionHtml}
    </div>
  `;
}

function categoryBadgeHtml(cat) {
  const safeCat = escapeHtml(cat || "Other");
  const slug = String(cat || "Other").replace(/\s+/g, "-").replace(/[^a-zA-Z0-9_-]/g, "");
  const svg = CAT_SVGS[cat] || CAT_SVGS.Other;
  return `
    <span class="cat-cell">
      <span class="cat-ico ico-${slug}">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${svg}</svg>
      </span>
      <span>${safeCat}</span>
    </span>
  `;
}

function fillSelect(selectEl, options, selected = "") {
  selectEl.innerHTML = "";
  for (const opt of options) {
    const el = document.createElement("option");
    el.value = opt;
    el.textContent = opt;
    selectEl.appendChild(el);
  }
  if (selected && options.includes(selected)) selectEl.value = selected;
}

function getSessionUser() {
  try {
    const raw = localStorage.getItem("expenseTrackerSession");
    const user = raw ? JSON.parse(raw) : null;
    return user && user.userId ? user : null;
  } catch (_) {
    return null;
  }
}

function requireAuth() {
  const user = getSessionUser();
  if (!user) {
    window.location.href = "index.html";
    return null;
  }
  return user;
}

function storageKey(userId, name) {
  return `finledger_${name}_${userId}`;
}

function loadStore(userId, name, fallback) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(userId, name))) ?? fallback;
  } catch (_) {
    return fallback;
  }
}

function saveStore(userId, name, val) {
  localStorage.setItem(storageKey(userId, name), JSON.stringify(val));
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  const sun = document.getElementById("themeSunIcon");
  const moon = document.getElementById("themeMoonIcon");
  if (sun) sun.classList.toggle("hidden", !isDark);
  if (moon) moon.classList.toggle("hidden", isDark);
  localStorage.setItem("finledgerTheme", isDark ? "dark" : "light");
}

function initSidebar(activePage) {
  const user = requireAuth();
  if (!user) return null;

  const sidebar = document.getElementById("sidebar");
  if (sidebar) {
    const displayName = user.name || user.userId;
    const navItems = [
      { id: "overview", href: "overview.html", label: "Overview" },
      { id: "transactions", href: "transactions.html", label: "Transactions" },
      { id: "planning", href: "planning.html", label: "Budgets & Goals" },
      { id: "analytics", href: "analytics.html", label: "Analytics" },
    ];
    sidebar.innerHTML = `
      <div>
        <div class="sidebar-brand">
          <div class="brand-left">
            <div class="hero-logo" style="width:34px; height:34px; border-radius:10px;">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="2" y="5" width="20" height="14" rx="3" />
                <path d="M16 12h4" />
              </svg>
            </div>
            <span>FinLedger</span>
          </div>
          <button id="themeToggleBtn" class="theme-btn" type="button" title="Toggle Light/Dark Mode" aria-label="Toggle Light/Dark Mode">
            <svg id="themeSunIcon" class="hidden" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
            <svg id="themeMoonIcon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
        </div>
        <nav class="nav-list" aria-label="Primary Navigation">
          ${navItems.map((n) => `<a class="nav-link ${activePage === n.id ? "active" : ""}" href="${n.href}">${n.label}</a>`).join("")}
        </nav>
      </div>
      <div class="sidebar-user">
        <div class="user-chip">
          <div class="avatar">${escapeHtml(displayName.charAt(0).toUpperCase())}</div>
          <div class="user-meta">
            <div class="name">${escapeHtml(displayName)}</div>
            <div class="handle">@${escapeHtml(user.userId)}</div>
          </div>
        </div>
        <button id="logoutBtn" class="logout-btn" type="button">Sign Out</button>
      </div>
    `;

    document.getElementById("themeToggleBtn").addEventListener("click", () => {
      const curr = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
      applyTheme(curr === "dark" ? "light" : "dark");
    });
    document.getElementById("logoutBtn").addEventListener("click", () => {
      localStorage.removeItem("expenseTrackerSession");
      window.location.href = "index.html";
    });
  }

  applyTheme(localStorage.getItem("finledgerTheme") || "light");
  return user;
}

async function fetchUserTransactions(userId) {
  const res = await fetch(`${API_BASE_URL}/expenses?userId=${encodeURIComponent(userId)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to load transactions.");
  return data;
}

async function postTransaction(payload) {
  const res = await fetch(`${API_BASE_URL}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    const detail = Array.isArray(data.details) ? data.details.join(" ") : data.error;
    throw new Error(detail || "Failed to save transaction.");
  }
  return data;
}

async function updateTransaction(expenseId, payload) {
  const res = await fetch(`${API_BASE_URL}/expenses/${encodeURIComponent(expenseId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    const detail = Array.isArray(data.details) ? data.details.join(" ") : data.error;
    throw new Error(detail || "Failed to update transaction.");
  }
  return data;
}

async function deleteTransaction(expenseId, userId) {
  const res = await fetch(
    `${API_BASE_URL}/expenses/${encodeURIComponent(expenseId)}?userId=${encodeURIComponent(userId)}`,
    { method: "DELETE" }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to delete transaction.");
  }
  return data;
}
