(async function () {
  const user = initSidebar("analytics");
  if (!user) return;

  const globalToast = document.getElementById("globalToast");
  const globalToastMsg = document.getElementById("globalToastMsg");
  const monthlyChartContainer = document.getElementById("monthlyChartContainer");
  const cashflowLabel = document.getElementById("cashflowLabel");
  const incomeRatioBar = document.getElementById("incomeRatioBar");
  const expenseRatioBar = document.getElementById("expenseRatioBar");
  const incomeShareText = document.getElementById("incomeShareText");
  const expenseShareText = document.getElementById("expenseShareText");
  const expenseBreakdownList = document.getElementById("expenseBreakdownList");
  const incomeBreakdownList = document.getElementById("incomeBreakdownList");

  function groupTotals(items, txType) {
    const map = {};
    for (const item of items) {
      if ((item.type || "expense") !== txType) continue;
      map[item.category] = (map[item.category] || 0) + Number(item.amount || 0);
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }

  function renderMonthlyChart(items) {
    if (!items.length) {
      monthlyChartContainer.innerHTML = '<div class="kpi-sub">Add transactions to view monthly trends.</div>';
      return;
    }
    const byMonth = {};
    for (const item of items) {
      const m = String(item.date || "").slice(0, 7);
      if (!m) continue;
      if (!byMonth[m]) byMonth[m] = { income: 0, expense: 0 };
      byMonth[m][(item.type || "expense") === "income" ? "income" : "expense"] += Number(item.amount || 0);
    }
    const months = Object.keys(byMonth).sort().slice(-6);
    const maxVal = Math.max(1, ...months.map((m) => Math.max(byMonth[m].income, byMonth[m].expense)));
    const colW = 104;
    const svgW = Math.max(420, months.length * colW + 40);
    const chartH = 150;

    const bars = months.map((m, i) => {
      const x = 30 + i * colW;
      const incH = Math.round((byMonth[m].income / maxVal) * chartH);
      const expH = Math.round((byMonth[m].expense / maxVal) * chartH);
      return `
        <g>
          <rect x="${x}" y="${chartH - incH + 10}" width="26" height="${incH}" rx="4" fill="#10B981">
            <title>${m} Income: ${formatCurrency(byMonth[m].income)}</title>
          </rect>
          <rect x="${x + 32}" y="${chartH - expH + 10}" width="26" height="${expH}" rx="4" fill="#EF4444">
            <title>${m} Expense: ${formatCurrency(byMonth[m].expense)}</title>
          </rect>
          <text x="${x + 29}" y="${chartH + 30}" text-anchor="middle" fill="var(--text-muted)" font-size="11" font-weight="600">${m}</text>
        </g>
      `;
    }).join("");

    monthlyChartContainer.innerHTML = `
      <svg width="${svgW}" height="200" viewBox="0 0 ${svgW} 200">
        <line x1="20" y1="${chartH + 10}" x2="${svgW - 10}" y2="${chartH + 10}" stroke="var(--border)" stroke-width="1" />
        ${bars}
      </svg>
    `;
  }

  function renderBreakdownBars(container, entries, isIncome) {
    if (!entries.length) {
      container.innerHTML = `<div class="kpi-sub">No ${isIncome ? "income" : "expense"} data yet.</div>`;
      return;
    }
    const maxVal = entries[0][1];
    container.innerHTML = entries.map(([cat, amt]) => {
      const pct = maxVal > 0 ? Math.round((amt / maxVal) * 100) : 0;
      return `
        <div class="breakdown-row">
          <span>${cat}</span>
          <div class="breakdown-track"><div class="breakdown-fill ${isIncome ? "income" : ""}" style="width:${pct}%"></div></div>
          <span class="mono" style="text-align:right; font-weight:600;">${formatCurrency(amt)}</span>
        </div>
      `;
    }).join("");
  }

  try {
    const data = await fetchUserTransactions(user.userId);
    const totalIncome = Number(data.totalIncome || 0);
    const totalExpense = Number(data.totalExpense || 0);
    const netIncome = Number(data.netIncome ?? totalIncome - totalExpense);
    const items = data.items || [];

    renderMonthlyChart(items);
    renderBreakdownBars(expenseBreakdownList, groupTotals(items, "expense"), false);
    renderBreakdownBars(incomeBreakdownList, groupTotals(items, "income"), true);

    const combined = totalIncome + totalExpense;
    if (combined > 0) {
      const incPct = Math.round((totalIncome / combined) * 100);
      const expPct = 100 - incPct;
      incomeRatioBar.style.width = `${incPct}%`;
      expenseRatioBar.style.width = `${expPct}%`;
      incomeShareText.textContent = `Income: ${incPct}% (${formatCurrency(totalIncome)})`;
      expenseShareText.textContent = `Expenses: ${expPct}% (${formatCurrency(totalExpense)})`;
      cashflowLabel.textContent = netIncome >= 0 ? "Net Surplus" : "Net Deficit";
    }
  } catch (err) {
    showToast(globalToast, globalToastMsg, err.message || "Network error loading analytics.", "error");
  }
})();
