(function () {
  if (getSessionUser()) {
    window.location.href = "overview.html";
    return;
  }

  const authHeading = document.getElementById("authHeading");
  const authSubheading = document.getElementById("authSubheading");
  const authToast = document.getElementById("authToast");
  const authToastMsg = document.getElementById("authToastMsg");
  const tabLogin = document.getElementById("tabLogin");
  const tabRegister = document.getElementById("tabRegister");
  const authForm = document.getElementById("authForm");
  const authUserId = document.getElementById("authUserId");
  const authNameGroup = document.getElementById("authNameGroup");
  const authName = document.getElementById("authName");
  const authPassword = document.getElementById("authPassword");
  const togglePasswordBtn = document.getElementById("togglePasswordBtn");
  const eyeIconOpen = document.getElementById("eyeIconOpen");
  const eyeIconClosed = document.getElementById("eyeIconClosed");
  const authSubmitBtn = document.getElementById("authSubmitBtn");

  let authMode = "login";

  function setAuthMode(mode) {
    authMode = mode;
    hideToast(authToast);
    if (mode === "register") {
      tabRegister.classList.add("active");
      tabLogin.classList.remove("active");
      authNameGroup.classList.remove("hidden");
      authHeading.textContent = "Create your account";
      authSubheading.textContent = "Start tracking income, expenses, budgets, and goals.";
      authSubmitBtn.textContent = "Create Account";
    } else {
      tabLogin.classList.add("active");
      tabRegister.classList.remove("active");
      authNameGroup.classList.add("hidden");
      authHeading.textContent = "Welcome back";
      authSubheading.textContent = "Sign in to access your personal finance workspace.";
      authSubmitBtn.textContent = "Sign In";
    }
  }

  tabLogin.addEventListener("click", () => setAuthMode("login"));
  tabRegister.addEventListener("click", () => setAuthMode("register"));

  togglePasswordBtn.addEventListener("click", () => {
    const isHidden = authPassword.type === "password";
    authPassword.type = isHidden ? "text" : "password";
    eyeIconOpen.classList.toggle("hidden", isHidden);
    eyeIconClosed.classList.toggle("hidden", !isHidden);
    togglePasswordBtn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
  });

  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideToast(authToast);

    const userId = authUserId.value.trim().toLowerCase();
    const name = authName.value.trim();
    const password = authPassword.value;

    if (!userId || !password) {
      showToast(authToast, authToastMsg, "User ID and password are required.", "error");
      return;
    }

    const prev = authSubmitBtn.textContent;
    authSubmitBtn.disabled = true;
    authSubmitBtn.textContent = authMode === "register" ? "Creating Account..." : "Signing In...";

    try {
      const endpoint = authMode === "register" ? "/auth/register" : "/auth/login";
      const payload = authMode === "register" ? { userId, name, password } : { userId, password };
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(Array.isArray(data.details) ? data.details.join(" ") : (data.error || "Auth failed."));
      }
      localStorage.setItem("expenseTrackerSession", JSON.stringify(data.user));
      window.location.href = "overview.html";
    } catch (err) {
      showToast(authToast, authToastMsg, err.message, "error");
    } finally {
      authSubmitBtn.disabled = false;
      authSubmitBtn.textContent = prev;
    }
  });
})();
