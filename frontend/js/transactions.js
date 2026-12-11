(async function () {
  const user = initSidebar("transactions");
  if (!user) return;

  const globalToast = document.getElementById("globalToast");
  const globalToastMsg = document.getElementById("globalToastMsg");

  const formTitle = document.getElementById("formTitle");
  const typeExpenseBtn = document.getElementById("typeExpenseBtn");
  const typeIncomeBtn = document.getElementById("typeIncomeBtn");
  const transactionForm = document.getElementById("transactionForm");
  const amountInput = document.getElementById("amountInput");
  const splitBox = document.getElementById("splitBox");
  const splitToggle = document.getElementById("splitToggle");
  const splitFields = document.getElementById("splitFields");
  const splitPeople = document.getElementById("splitPeople");
  const applySplitBtn = document.getElementById("applySplitBtn");
  const categoryLabel = document.getElementById("categoryLabel");
  const categoryInput = document.getElementById("categoryInput");
  const dateInput = document.getElementById("dateInput");
  const noteInput = document.getElementById("noteInput");
  const submitBtn = document.getElementById("submitBtn");
  const resetBtn = document.getElementById("resetBtn");

  const typeFilterBtns = document.querySelectorAll(".tab-pills button");
  const filterCategory = document.getElementById("filterCategory");
  const filterDate = document.getElementById("filterDate");
  const searchNote = document.getElementById("searchNote");
  const clearFiltersBtn = document.getElementById("clearFiltersBtn");
  const transactionTableBody = document.getElementById("transactionTableBody");
  const exportCsvBtn = document.getElementById("exportCsvBtn");

  let activeFormType = "expense";
  let activeFilterType = "";
  let editingId = null;
  let allItemsCache = [];

  function setFormType(txType) {
    activeFormType = txType;
    typeExpenseBtn.classList.toggle("active", txType === "expense");
    typeIncomeBtn.classList.toggle("active", txType === "income");
    splitBox.classList.toggle("hidden", txType === "income");
    categoryLabel.textContent = txType === "income" ? "Income Source *" : "Category *";
    submitBtn.textContent = editingId
      ? (txType === "income" ? "Update Income" : "Update Expense")
      : (txType === "income" ? "Save Income" : "Save Expense");
    fillSelect(categoryInput, txType === "income" ? INCOME_SOURCES : EXPENSE_CATEGORIES);
  }

  function resetForm() {
    editingId = null;
    formTitle.textContent = "Add Transaction";
    typeExpenseBtn.disabled = false;
    typeIncomeBtn.disabled = false;
    transactionForm.reset();
    splitFields.classList.add("hidden");
    dateInput.value = getTodayISO();
    setFormType("expense");
  }

  function startEdit(item) {
    const txType = item.type || "expense";
    editingId = item.expenseId;
    formTitle.textContent = txType === "income" ? "Edit Income" : "Edit Expense";
    setFormType(txType);
    typeExpenseBtn.disabled = false;
    typeIncomeBtn.disabled = false;
    fillSelect(categoryInput, txType === "income" ? INCOME_SOURCES : EXPENSE_CATEGORIES, item.category);
    amountInput.value = item.amount;
    dateInput.value = item.date;
    noteInput.value = item.note || "";
    hideToast(globalToast);
    amountInput.focus();
  }

  function getFilteredItems() {
    const q = searchNote.value.trim().toLowerCase();
    const cat = filterCategory.value;
    const dt = filterDate.value;

    return allItemsCache.filter((item) => {
      const txType = item.type || "expense";
      if (activeFilterType && txType !== activeFilterType) return false;
      if (cat && item.category !== cat) return false;
      if (dt && item.date !== dt) return false;
      if (q && !(item.note || "").toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function resetAllFilters() {
    activeFilterType = "";
    typeFilterBtns.forEach((b) => b.classList.toggle("active", b.dataset.type === ""));
    filterCategory.value = "";
    filterDate.value = "";
    searchNote.value = "";
    applyLedgerFilters();
  }

  function applyLedgerFilters() {
    const filtered = getFilteredItems();

    if (!filtered.length) {
      const hasFilters = Boolean(activeFilterType || filterCategory.value || filterDate.value || searchNote.value.trim());
      transactionTableBody.innerHTML = `<tr><td colspan="6">${emptyStateHtml({
        title: hasFilters ? "No matching transactions" : "No transactions yet",
        subtitle: hasFilters
          ? "Try clearing your active filters or search query."
          : "Use the form on the left to add your first expense or income.",
        actionLabel: hasFilters ? "Reset Filters" : "+ Add Entry",
        actionId: hasFilters ? "emptyResetFiltersBtn" : "emptyFocusFormBtn",
      })}</td></tr>`;
      const resetFiltersBtn = document.getElementById("emptyResetFiltersBtn");
      if (resetFiltersBtn) resetFiltersBtn.addEventListener("click", resetAllFilters);
      const focusFormBtn = document.getElementById("emptyFocusFormBtn");
      if (focusFormBtn) focusFormBtn.addEventListener("click", () => amountInput.focus());
      return;
    }

    transactionTableBody.innerHTML = "";
    for (const item of filtered) {
      const isInc = (item.type || "expense") === "income";
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${escapeHtml(item.date)}</td>
        <td class="${isInc ? "text-income" : "text-expense"}" style="font-weight:700;">${isInc ? "Income" : "Expense"}</td>
        <td>${categoryBadgeHtml(item.category)}</td>
        <td>${escapeHtml(item.note || "—")}</td>
        <td class="amount-cell ${isInc ? "text-income" : "text-expense"}">${isInc ? "+" : "-"}${formatCurrency(item.amount)}</td>
        <td style="white-space:nowrap;">
          <button type="button" class="btn btn-secondary btn-sm edit-btn">Edit</button>
          <button type="button" class="btn btn-ghost btn-sm del-btn" style="color:var(--expense);">Delete</button>
        </td>
      `;
      tr.querySelector(".edit-btn").addEventListener("click", () => startEdit(item));
      tr.querySelector(".del-btn").addEventListener("click", async (e) => {
        if (!confirm(`Delete ${item.category} (${formatCurrency(item.amount)})?`)) return;
        const btn = e.currentTarget;
        setButtonLoading(btn, true, "...", "Delete");
        try {
          const data = await deleteTransaction(item.expenseId, user.userId);
          showToast(globalToast, globalToastMsg, data.message || "Deleted.", "success");
          if (editingId === item.expenseId) resetForm();
          await loadTransactions();
        } catch (err) {
          showToast(globalToast, globalToastMsg, err.message, "error");
          setButtonLoading(btn, false, "...", "Delete");
        }
      });
      transactionTableBody.appendChild(tr);
    }
  }

  async function loadTransactions() {
    const skel = '<tr><td colspan="6"><div class="skeleton"></div></td></tr>';
    transactionTableBody.innerHTML = skel + skel + skel;
    try {
      const data = await fetchUserTransactions(user.userId);
      allItemsCache = data.items || [];
      applyLedgerFilters();
    } catch (err) {
      showToast(globalToast, globalToastMsg, err.message || "Network error loading ledger.", "error");
      transactionTableBody.innerHTML = '<tr><td colspan="6" class="empty-state">Unable to load transactions.</td></tr>';
    }
  }

  typeExpenseBtn.addEventListener("click", () => setFormType("expense"));
  typeIncomeBtn.addEventListener("click", () => setFormType("income"));
  resetBtn.addEventListener("click", () => { resetForm(); hideToast(globalToast); });

  document.querySelectorAll(".amt-chip").forEach((c) => {
    c.addEventListener("click", () => { amountInput.value = c.dataset.amt; });
  });

  splitToggle.addEventListener("change", () => splitFields.classList.toggle("hidden", !splitToggle.checked));
  applySplitBtn.addEventListener("click", () => {
    const total = parseFloat(amountInput.value);
    const people = parseInt(splitPeople.value, 10);
    if (!Number.isNaN(total) && total > 0 && people >= 2) {
      amountInput.value = (total / people).toFixed(2);
      if (!noteInput.value.includes("Split")) {
        noteInput.value = `${noteInput.value.trim()} (Split 1/${people})`.trim();
      }
    }
  });

  transactionForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideToast(globalToast);
    const amt = parseFloat(amountInput.value);
    if (Number.isNaN(amt) || amt <= 0 || !dateInput.value) {
      showToast(globalToast, globalToastMsg, "Valid amount and date are required.", "error");
      return;
    }

    const prev = submitBtn.textContent;
    setButtonLoading(submitBtn, true, "Saving...", prev);

    const payload = {
      userId: user.userId,
      type: activeFormType,
      amount: amt,
      category: categoryInput.value,
      date: dateInput.value,
      note: noteInput.value.trim(),
    };

    let savedOk = false;
    try {
      const data = editingId
        ? await updateTransaction(editingId, payload)
        : await postTransaction(payload);
      showToast(globalToast, globalToastMsg, data.message || "Saved.", "success");
      resetForm();
      savedOk = true;
      await loadTransactions();
    } catch (err) {
      showToast(globalToast, globalToastMsg, err.message, "error");
    } finally {
      submitBtn.disabled = false;
      if (!savedOk) {
        submitBtn.textContent = prev;
      }
    }
  });

  typeFilterBtns.forEach((btn) => btn.addEventListener("click", () => {
    typeFilterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilterType = btn.dataset.type || "";
    applyLedgerFilters();
  }));
  filterCategory.addEventListener("change", applyLedgerFilters);
  filterDate.addEventListener("change", applyLedgerFilters);
  searchNote.addEventListener("input", applyLedgerFilters);
  clearFiltersBtn.addEventListener("click", resetAllFilters);

  exportCsvBtn.addEventListener("click", () => {
    const rowsToExport = getFilteredItems();
    if (!rowsToExport.length) {
      showToast(globalToast, globalToastMsg, "No transactions available to export.", "error");
      return;
    }
    const rows = [["Date", "Type", "Category", "Note", "Amount"]];
    for (const item of rowsToExport) {
      rows.push([item.date, item.type || "expense", item.category, `"${String(item.note || "").replace(/"/g, '""')}"`, item.amount]);
    }
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finledger_${user.userId}_${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(globalToast, globalToastMsg, `Exported ${rowsToExport.length} transaction(s) to CSV.`, "success");
  });

  fillSelect(filterCategory, ["", ...new Set([...EXPENSE_CATEGORIES, ...INCOME_SOURCES])]);
  filterCategory.options[0].textContent = "All Categories / Sources";
  resetForm();
  await loadTransactions();
})();
