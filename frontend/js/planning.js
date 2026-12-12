(async function () {
  const user = initSidebar("planning");
  if (!user) return;

  const globalToast = document.getElementById("globalToast");
  const globalToastMsg = document.getElementById("globalToastMsg");

  const budgetForm = document.getElementById("budgetForm");
  const budgetCatSelect = document.getElementById("budgetCatSelect");
  const budgetLimitInput = document.getElementById("budgetLimitInput");
  const categoryBudgetsList = document.getElementById("categoryBudgetsList");

  const jarForm = document.getElementById("jarForm");
  const jarNameInput = document.getElementById("jarNameInput");
  const jarTargetInput = document.getElementById("jarTargetInput");
  const jarSavedInput = document.getElementById("jarSavedInput");
  const jarsList = document.getElementById("jarsList");

  const billForm = document.getElementById("billForm");
  const billNameInput = document.getElementById("billNameInput");
  const billAmtInput = document.getElementById("billAmtInput");
  const billDueDateInput = document.getElementById("billDueDateInput");
  const billsList = document.getElementById("billsList");

  let allItemsCache = [];

  function renderPlanning() {
    const budgets = loadStore(user.userId, "budgets", {});
    const currMonth = getTodayISO().slice(0, 7);
    const monthSpendByCat = {};
    for (const item of allItemsCache) {
      if ((item.type || "expense") !== "expense") continue;
      if (!String(item.date || "").startsWith(currMonth)) continue;
      monthSpendByCat[item.category] = (monthSpendByCat[item.category] || 0) + Number(item.amount || 0);
    }

    const budgetEntries = Object.entries(budgets);
    if (!budgetEntries.length) {
      categoryBudgetsList.innerHTML = '<p class="kpi-sub">No category limits set yet.</p>';
    } else {
      categoryBudgetsList.innerHTML = "";
      budgetEntries.forEach(([cat, limit]) => {
        const spent = monthSpendByCat[cat] || 0;
        const pct = Math.min(100, Math.round((spent / limit) * 100));
        const cls = spent > limit ? "over" : pct >= 80 ? "warn" : "";
        const div = document.createElement("div");
        div.className = "budget-item";
        div.innerHTML = `
          <div class="budget-item-head">
            <span>${cat}</span>
            <span class="mono">${formatCurrency(spent)} / ${formatCurrency(limit)} <button class="btn btn-ghost btn-sm" type="button" title="Remove budget">&times;</button></span>
          </div>
          <div class="budget-track"><div class="budget-fill ${cls}" style="width:${pct}%"></div></div>
        `;
        div.querySelector("button").addEventListener("click", () => {
          delete budgets[cat];
          saveStore(user.userId, "budgets", budgets);
          renderPlanning();
        });
        categoryBudgetsList.appendChild(div);
      });
    }

    // Savings Jars
    const jars = loadStore(user.userId, "jars", []);
    if (!jars.length) {
      jarsList.innerHTML = '<p class="kpi-sub">Create a savings jar above to track goals.</p>';
    } else {
      jarsList.innerHTML = "";
      jars.forEach((jar, idx) => {
        const pct = Math.min(100, Math.round((jar.saved / Math.max(1, jar.target)) * 100));
        const remaining = Math.max(0, jar.target - jar.saved);
        const div = document.createElement("div");
        div.className = "jar-card";
        div.innerHTML = `
          <div class="jar-top">
            <svg width="46" height="46" viewBox="0 0 46 46" style="transform:rotate(-90deg); flex-shrink:0;">
              <circle cx="23" cy="23" r="17" fill="none" stroke="var(--border)" stroke-width="6" />
              <circle cx="23" cy="23" r="17" fill="none" stroke="#10B981" stroke-width="6" stroke-dasharray="${(pct / 100) * 107} 107" />
            </svg>
            <div style="flex:1; min-width:0;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong style="font-size:0.92rem;">${jar.name}</strong>
                <button class="btn btn-ghost btn-sm jar-del" type="button" title="Delete jar">&times;</button>
              </div>
              <div class="kpi-sub mono">${formatCurrency(jar.saved)} / ${formatCurrency(jar.target)} (${pct}%)</div>
              <div class="kpi-sub">${remaining === 0 ? "Goal reached!" : `${formatCurrency(remaining)} remaining`}</div>
            </div>
          </div>
          <div class="jar-actions">
            <input type="number" min="0" step="1" placeholder="Amount ₹" aria-label="Custom savings amount" />
            <button class="btn btn-primary btn-sm jar-add" type="button">+ Add</button>
            <button class="btn btn-secondary btn-sm jar-set" type="button">Set</button>
          </div>
        `;
        const amtBox = div.querySelector("input");
        div.querySelector(".jar-add").addEventListener("click", () => {
          const val = parseFloat(amtBox.value);
          if (Number.isNaN(val) || val <= 0) return;
          jars[idx].saved += val;
          saveStore(user.userId, "jars", jars);
          renderPlanning();
        });
        div.querySelector(".jar-set").addEventListener("click", () => {
          const val = parseFloat(amtBox.value);
          if (Number.isNaN(val) || val < 0) return;
          jars[idx].saved = val;
          saveStore(user.userId, "jars", jars);
          renderPlanning();
        });
        div.querySelector(".jar-del").addEventListener("click", () => {
          jars.splice(idx, 1);
          saveStore(user.userId, "jars", jars);
          renderPlanning();
        });
        jarsList.appendChild(div);
      });
    }

    // Recurring Bills
    const bills = loadStore(user.userId, "bills", []);
    if (!bills.length) {
      billsList.innerHTML = '<p class="kpi-sub">Add recurring bills (Rent, Wi-Fi) above.</p>';
    } else {
      billsList.innerHTML = "";
      const today = new Date(getTodayISO() + "T00:00:00");
      bills.forEach((bill, idx) => {
        const dueStr = bill.dueDate || `${currMonth}-${String(bill.day || 1).padStart(2, "0")}`;
        const dueObj = new Date(dueStr + "T00:00:00");
        const diffDays = Math.round((dueObj - today) / 86400000);
        const isPaidThisMonth = bill.lastPaidMonth === currMonth;

        let badgeText = "";
        let badgeCls = "due-soon";
        if (isPaidThisMonth) {
          badgeText = "Paid this month";
          badgeCls = "due-ok";
        } else if (diffDays < 0) {
          badgeText = `Overdue by ${Math.abs(diffDays)}d (${dueStr})`;
          badgeCls = "due-over";
        } else if (diffDays === 0) {
          badgeText = "Due today";
          badgeCls = "due-over";
        } else {
          badgeText = `Due in ${diffDays}d (${dueStr})`;
          badgeCls = diffDays <= 5 ? "due-soon" : "due-ok";
        }

        const row = document.createElement("div");
        row.className = "bill-row";
        row.innerHTML = `
          <div>
            <div style="font-weight:700; font-size:0.88rem;">${bill.name}</div>
            <div class="kpi-sub mono">${formatCurrency(bill.amount)}</div>
            <span class="due-pill ${badgeCls}">${badgeText}</span>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            <button class="btn ${isPaidThisMonth ? "btn-secondary" : "btn-primary"} btn-sm bill-pay" type="button" ${isPaidThisMonth ? "disabled" : ""}>${isPaidThisMonth ? "Paid &#10003;" : "Mark Paid"}</button>
            <button class="btn btn-ghost btn-sm bill-del" type="button" title="Delete bill">&times;</button>
          </div>
        `;
        row.querySelector(".bill-pay").addEventListener("click", async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          btn.textContent = "Logging...";
          try {
            await postTransaction({
              userId: user.userId,
              type: "expense",
              amount: bill.amount,
              category: "Bills",
              date: getTodayISO(),
              note: `Recurring: ${bill.name}`,
            });
            bills[idx].lastPaidMonth = currMonth;
            saveStore(user.userId, "bills", bills);
            showToast(globalToast, globalToastMsg, `Logged ${bill.name} to Expenses.`, "success");
            const data = await fetchUserTransactions(user.userId);
            allItemsCache = data.items || [];
            renderPlanning();
          } catch (err) {
            showToast(globalToast, globalToastMsg, err.message, "error");
            btn.disabled = false;
            btn.textContent = "Mark Paid";
          }
        });
        row.querySelector(".bill-del").addEventListener("click", () => {
          if (!confirm(`Remove recurring bill "${bill.name}" (${formatCurrency(bill.amount)})?`)) return;
          bills.splice(idx, 1);
          saveStore(user.userId, "bills", bills);
          renderPlanning();
        });
        billsList.appendChild(row);
      });
    }
  }

  budgetForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const limit = parseFloat(budgetLimitInput.value);
    if (Number.isNaN(limit) || limit <= 0) return;
    const budgets = loadStore(user.userId, "budgets", {});
    budgets[budgetCatSelect.value] = limit;
    saveStore(user.userId, "budgets", budgets);
    budgetLimitInput.value = "";
    renderPlanning();
  });

  jarForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = jarNameInput.value.trim();
    const target = parseFloat(jarTargetInput.value);
    const saved = parseFloat(jarSavedInput.value || 0);
    if (!name || Number.isNaN(target) || target <= 0) return;
    const jars = loadStore(user.userId, "jars", []);
    jars.push({ name, target, saved: Math.max(0, saved) });
    saveStore(user.userId, "jars", jars);
    jarForm.reset();
    renderPlanning();
  });

  billForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = billNameInput.value.trim();
    const amount = parseFloat(billAmtInput.value);
    const dueDate = billDueDateInput.value;
    if (!name || Number.isNaN(amount) || amount <= 0 || !dueDate) return;
    const bills = loadStore(user.userId, "bills", []);
    bills.push({ name, amount, dueDate });
    saveStore(user.userId, "bills", bills);
    billForm.reset();
    billDueDateInput.value = getTodayISO();
    renderPlanning();
  });

  fillSelect(budgetCatSelect, EXPENSE_CATEGORIES);
  billDueDateInput.value = getTodayISO();
  renderPlanning();

  try {
    const data = await fetchUserTransactions(user.userId);
    allItemsCache = data.items || [];
    renderPlanning();
  } catch (err) {
    showToast(globalToast, globalToastMsg, err.message || "Could not sync latest expenses.", "error");
  }
})();
