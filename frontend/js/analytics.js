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
      monthlyChartContainer.innerHTML = emptyStateHtml({
        title: "No monthly trend data yet",
        subtitle: "Add income or expense entries to view side-by-side monthly trends.",
        actionLabel: "+ Add Entry",
        actionHref: "transactions.html",
      });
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
    const colW = 108;
    const axisLeft = 56;
    const svgW = Math.max(460, months.length * colW + axisLeft + 24);
    const chartH = 150;

    const formatAxisTick = (val) => {
      if (val >= 100000) return `\u20B9${(val / 100000).toFixed(1)}L`;
      if (val >= 1000) return `\u20B9${(val / 1000).toFixed(val >= 10000 ? 0 : 1)}k`;
      return `\u20B9${Math.round(val)}`;
    };

    const gridLines = [0, 0.5, 1].map((f) => {
      const y = Math.round(chartH + 10 - f * chartH);
      const tickVal = maxVal * f;
      return `
        <line x1="${axisLeft}" y1="${y}" x2="${svgW - 10}" y2="${y}" stroke="var(--border)" stroke-dasharray="${f === 0 ? "none" : "3 3"}" stroke-width="${f === 0 ? "1.5" : "1"}" />
        <text x="${axisLeft - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="10" font-weight="600">${formatAxisTick(tickVal)}</text>
      `;
    }).join("");

    const bars = months.map((m, i) => {
      const x = axisLeft + 16 + i * colW;
      const incH = byMonth[m].income > 0 ? Math.max(4, Math.round((byMonth[m].income / maxVal) * chartH)) : 0;
      const expH = byMonth[m].expense > 0 ? Math.max(4, Math.round((byMonth[m].expense / maxVal) * chartH)) : 0;
      const net = byMonth[m].income - byMonth[m].expense;
      const tip = `${m} • Income: ${formatCurrency(byMonth[m].income)} | Expense: ${formatCurrency(byMonth[m].expense)} | Net: ${net < 0 ? "-" : "+"}${formatCurrency(net)}`;
      return `
        <g class="month-bar-group" data-tip="${escapeHtml(tip)}" style="cursor:pointer;">
          <rect x="${x}" y="${chartH - incH + 10}" width="26" height="${incH}" rx="4" fill="#10B981">
            <title>${escapeHtml(m)} Income: ${formatCurrency(byMonth[m].income)}</title>
          </rect>
          <rect x="${x + 32}" y="${chartH - expH + 10}" width="26" height="${expH}" rx="4" fill="#EF4444">
            <title>${escapeHtml(m)} Expense: ${formatCurrency(byMonth[m].expense)}</title>
          </rect>
          <text x="${x + 29}" y="${chartH + 30}" text-anchor="middle" fill="var(--text-muted)" font-size="11" font-weight="600">${escapeHtml(m)}</text>
        </g>
      `;
    }).join("");

    monthlyChartContainer.innerHTML = `
      <div id="monthlyTooltip" class="chart-tooltip"></div>
      <svg width="${svgW}" height="200" viewBox="0 0 ${svgW} 200" role="img" aria-label="Monthly Income vs Expenses Bar Chart">
        ${gridLines}
        ${bars}
      </svg>
    `;

    const tooltip = document.getElementById("monthlyTooltip");
    monthlyChartContainer.querySelectorAll(".month-bar-group").forEach((grp) => {
      grp.addEventListener("mouseenter", () => {
        tooltip.textContent = grp.dataset.tip;
        tooltip.style.opacity = "1";
      });
      grp.addEventListener("mousemove", (e) => {
        const rect = monthlyChartContainer.getBoundingClientRect();
        const maxLeft = Math.max(8, rect.width - 260);
        tooltip.style.left = `${Math.min(maxLeft, Math.max(8, e.clientX - rect.left + 12))}px`;
        tooltip.style.top = `${Math.max(8, e.clientY - rect.top - 28)}px`;
      });
      grp.addEventListener("mouseleave", () => { tooltip.style.opacity = "0"; });
    });
  }

  function renderBreakdownBars(container, entries, isIncome) {
    if (!entries.length) {
      container.innerHTML = emptyStateHtml({
        title: `No ${isIncome ? "income" : "expense"} data yet`,
        subtitle: `Record ${isIncome ? "an income" : "an expense"} transaction to inspect this breakdown.`,
        actionLabel: "+ Add Entry",
        actionHref: "transactions.html",
      });
      return;
    }
    const maxVal = entries[0][1];
    container.innerHTML = entries.map(([cat, amt]) => {
      const pct = maxVal > 0 ? Math.round((amt / maxVal) * 100) : 0;
      return `
        <div class="breakdown-row">
          <span>${escapeHtml(cat)}</span>
          <div class="breakdown-track"><div class="breakdown-fill ${isIncome ? "income" : ""}" style="width:${pct}%"></div></div>
          <span class="mono" style="text-align:right; font-weight:600;">${formatCurrency(amt)}</span>
        </div>
      `;
    }).join("");
  }

  const skelList = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
  expenseBreakdownList.innerHTML = skelList;
  incomeBreakdownList.innerHTML = skelList;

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
    monthlyChartContainer.innerHTML = '<div class="kpi-sub">Unable to load monthly trend chart.</div>';
    expenseBreakdownList.innerHTML = '<div class="kpi-sub">Unable to load expense breakdown.</div>';
    incomeBreakdownList.innerHTML = '<div class="kpi-sub">Unable to load income breakdown.</div>';
  }
})();
