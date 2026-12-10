(async function () {
  const user = initSidebar("overview");
  if (!user) return;

  const displayName = user.name || user.userId;
  document.getElementById("welcomeHeading").textContent = `Welcome back, ${displayName.split(" ")[0]}`;

  const globalToast = document.getElementById("globalToast");
  const globalToastMsg = document.getElementById("globalToastMsg");
  const budgetAlertsBox = document.getElementById("budgetAlertsBox");
  const kpiNetIncome = document.getElementById("kpiNetIncome");
  const healthBadge = document.getElementById("healthBadge");
  const kpiTotalIncome = document.getElementById("kpiTotalIncome");
  const kpiTotalExpense = document.getElementById("kpiTotalExpense");
  const kpiTopCategory = document.getElementById("kpiTopCategory");
  const insightsList = document.getElementById("insightsList");
  const overviewGoalsCard = document.getElementById("overviewGoalsCard");
  const overviewGoalsList = document.getElementById("overviewGoalsList");
  const donutContainer = document.getElementById("donutContainer");
  const recentTableBody = document.getElementById("recentTableBody");

  function renderBudgetAlertsAndGoals(items) {
    const budgets = loadStore(user.userId, "budgets", {});
    const currMonth = getTodayISO().slice(0, 7);
    const monthSpendByCat = {};
    for (const item of items) {
      if ((item.type || "expense") !== "expense") continue;
      if (!String(item.date || "").startsWith(currMonth)) continue;
      monthSpendByCat[item.category] = (monthSpendByCat[item.category] || 0) + Number(item.amount || 0);
    }

    const exceeded = [];
    const nearLimit = [];
    for (const [cat, limit] of Object.entries(budgets)) {
      const spent = monthSpendByCat[cat] || 0;
      if (spent > limit) {
        exceeded.push(`${cat} exceeded by ${formatCurrency(spent - limit)}`);
      } else if (limit > 0 && spent / limit >= 0.8) {
        nearLimit.push(`${cat} at ${Math.round((spent / limit) * 100)}%`);
      }
    }

    if (exceeded.length || nearLimit.length) {
      budgetAlertsBox.className = `alert-banner ${exceeded.length ? "" : "warn"}`;
      const msg = exceeded.length
        ? `Budget Exceeded: ${exceeded.join(" • ")}`
        : `Budget Warning: ${nearLimit.join(" • ")}`;
      budgetAlertsBox.innerHTML = `
        <span>${msg}</span>
        <a href="planning.html" class="btn btn-secondary btn-sm">Review Budgets</a>
      `;
    } else {
      budgetAlertsBox.className = "hidden";
    }

    const jars = loadStore(user.userId, "jars", []);
    if (!jars.length) {
      overviewGoalsCard.classList.add("hidden");
    } else {
      overviewGoalsCard.classList.remove("hidden");
      overviewGoalsList.innerHTML = jars.map((jar) => {
        const pct = Math.min(100, Math.round((jar.saved / Math.max(1, jar.target)) * 100));
        const remaining = Math.max(0, jar.target - jar.saved);
        const status = remaining === 0 ? "Goal Reached!" : `${formatCurrency(remaining)} to go`;
        return `
          <div class="breakdown-row" style="grid-template-columns: 140px 1fr 185px;">
            <span style="font-weight:600;">${jar.name}</span>
            <div class="breakdown-track"><div class="breakdown-fill income" style="width:${pct}%"></div></div>
            <span class="mono" style="text-align:right; font-size:0.8rem;">${pct}% &bull; ${status}</span>
          </div>
        `;
      }).join("");
    }
  }

  function renderDonut(expenseEntries, totalExpense) {
    if (!expenseEntries.length || totalExpense <= 0) {
      donutContainer.innerHTML = '<div class="kpi-sub">Add expenses to view distribution.</div>';
      return;
    }
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    const circles = expenseEntries.map(([cat, amt], idx) => {
      const fraction = amt / totalExpense;
      const pct = Math.round(fraction * 100);
      const dash = fraction * circumference;
      const color = CHART_COLORS[idx % CHART_COLORS.length];
      const c = `<circle class="donut-slice" data-tip="${cat}: ${formatCurrency(amt)} (${pct}%)" cx="72" cy="72" r="${radius}" fill="none" stroke="${color}" stroke-width="20" stroke-dasharray="${dash} ${circumference}" stroke-dashoffset="${-offset}" style="cursor:pointer;" />`;
      offset += dash;
      return c;
    }).join("");

    const legend = expenseEntries.map(([cat, amt], idx) => {
      const pct = Math.round((amt / totalExpense) * 100);
      const color = CHART_COLORS[idx % CHART_COLORS.length];
      return `
        <div class="legend-item">
          <span class="legend-left"><span class="legend-dot" style="background:${color}"></span>${cat}</span>
          <span class="mono" style="font-weight:600;">${pct}% (${formatCurrency(amt)})</span>
        </div>
      `;
    }).join("");

    donutContainer.innerHTML = `
      <div id="donutTooltip" class="donut-tooltip"></div>
      <svg width="144" height="144" viewBox="0 0 144 144" style="transform:rotate(-90deg); flex-shrink:0;">
        <circle cx="72" cy="72" r="${radius}" fill="none" stroke="var(--bg-subtle)" stroke-width="20" />
        ${circles}
      </svg>
      <div class="legend-list">${legend}</div>
    `;

    const tooltip = document.getElementById("donutTooltip");
    donutContainer.querySelectorAll(".donut-slice").forEach((slice) => {
      slice.addEventListener("mouseenter", () => { tooltip.textContent = slice.dataset.tip; tooltip.style.opacity = "1"; });
      slice.addEventListener("mousemove", (e) => {
        const rect = donutContainer.getBoundingClientRect();
        tooltip.style.left = `${e.clientX - rect.left + 12}px`;
        tooltip.style.top = `${e.clientY - rect.top - 24}px`;
      });
      slice.addEventListener("mouseleave", () => { tooltip.style.opacity = "0"; });
    });
  }

  function renderSmartInsights(data, expenseEntries) {
    const totalIncome = Number(data.totalIncome || 0);
    const totalExpense = Number(data.totalExpense || 0);
    const items = data.items || [];
    if (!items.length) {
      insightsList.innerHTML = '<div class="insight-item"><span class="insight-dot"></span><span>Add your first income or expense to unlock insights.</span></div>';
      return;
    }

    const insights = [];
    if (expenseEntries.length && totalExpense > 0) {
      const [topCat, topAmt] = expenseEntries[0];
      const share = Math.round((topAmt / totalExpense) * 100);
      insights.push(`<strong>${topCat}</strong> makes up <strong>${share}%</strong> of your total spending (${formatCurrency(topAmt)}).`);
    }
    const byDay = {};
    for (const i of items) {
      if ((i.type || "expense") === "expense") {
        byDay[i.date] = (byDay[i.date] || 0) + Number(i.amount || 0);
      }
    }
    const topDay = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
    if (topDay) insights.push(`Highest spend day was <strong>${topDay[0]}</strong> (${formatCurrency(topDay[1])}).`);

    if (totalIncome > 0) {
      const net = totalIncome - totalExpense;
      insights.push(
        net >= 0
          ? `You are in a net surplus of <strong>${formatCurrency(net)}</strong>.`
          : `Expenses exceed income by <strong>${formatCurrency(Math.abs(net))}</strong>.`
      );
    }

    insightsList.innerHTML = insights.slice(0, 3)
      .map((txt) => `<div class="insight-item"><span class="insight-dot"></span><span>${txt}</span></div>`)
      .join("");
  }

  const skel = '<tr><td colspan="4"><div class="skeleton"></div></td></tr>';
  recentTableBody.innerHTML = skel + skel + skel;

  try {
    const data = await fetchUserTransactions(user.userId);
    const totalIncome = Number(data.totalIncome || 0);
    const totalExpense = Number(data.totalExpense || 0);
    const netIncome = Number(data.netIncome ?? totalIncome - totalExpense);
    const items = data.items || [];

    kpiTotalIncome.textContent = `+${formatCurrency(totalIncome)}`;
    kpiTotalExpense.textContent = `-${formatCurrency(totalExpense)}`;
    kpiNetIncome.textContent = `${netIncome < 0 ? "-" : ""}${formatCurrency(netIncome)}`;
    const savingsRate = totalIncome > 0 ? Math.round((netIncome / totalIncome) * 100) : 0;
    healthBadge.textContent = `${savingsRate}% Saved`;

    const map = {};
    for (const i of items) {
      if ((i.type || "expense") === "expense") {
        map[i.category] = (map[i.category] || 0) + Number(i.amount || 0);
      }
    }
    const expenseEntries = Object.entries(map).sort((a, b) => b[1] - a[1]);
    kpiTopCategory.textContent = expenseEntries.length ? expenseEntries[0][0] : "—";

    renderBudgetAlertsAndGoals(items);
    renderSmartInsights(data, expenseEntries);
    renderDonut(expenseEntries, totalExpense);

    if (!items.length) {
      recentTableBody.innerHTML = '<tr><td colspan="4" class="empty-state">No transactions recorded yet.</td></tr>';
    } else {
      recentTableBody.innerHTML = "";
      for (const item of items.slice(0, 5)) {
        const isInc = (item.type || "expense") === "income";
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${item.date}</td>
          <td>${categoryBadgeHtml(item.category)}</td>
          <td>${item.note || "—"}</td>
          <td class="amount-cell ${isInc ? "text-income" : "text-expense"}">${isInc ? "+" : "-"}${formatCurrency(item.amount)}</td>
        `;
        recentTableBody.appendChild(tr);
      }
    }
  } catch (err) {
    showToast(globalToast, globalToastMsg, err.message || "Network error loading overview.", "error");
    recentTableBody.innerHTML = '<tr><td colspan="4" class="empty-state">Unable to load transactions.</td></tr>';
  }
})();
