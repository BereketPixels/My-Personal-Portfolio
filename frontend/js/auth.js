async function handleLoginSubmit(event, setStatus) {
  event.preventDefault();
  const form = event.currentTarget;
  const email = form.email?.value?.trim() || "";
  const password = form.password?.value || "";

  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) return setStatus(data.error || "Login failed", true);

    const role = String(data.user?.role || "").toUpperCase();
    if (data.user) {
      localStorage.setItem("user", JSON.stringify(data.user));
    }
    localStorage.setItem("role", role);
    localStorage.setItem("isAdmin", role === "ADMIN" ? "true" : "false");
    if (data.token) {
      localStorage.setItem("adminToken", data.token);
    }

    if (role === "ADMIN") {
      window.location.href = "admin-dashboard.html";
    } else {
      window.location.href = "index.html";
    }
  } catch {
    setStatus("Server ናል መገናኘት አልተቻለም። Backend መነሳቱን ያረጋግጡ።", true);
  }
}

async function handleForgotPasswordSubmit(event, setStatus) {
  event.preventDefault();
  const form = event.currentTarget;
  const email = form.email?.value?.trim() || "";

  try {
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (!res.ok) return setStatus(data.error || "Request failed", true);
    setStatus(data.message, false);
  } catch {
    setStatus("Server ናል መገናኘት አልተቻለም።", true);
  }
}

async function handleResetPasswordSubmit(event, setStatus) {
  event.preventDefault();
  const form = event.currentTarget;
  const token = form.token?.value?.trim() || "";
  const newPassword = form.newPassword?.value || "";

  try {
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword })
    });
    const data = await res.json();
    if (!res.ok) return setStatus(data.error || "Reset failed", true);
    setStatus(data.message, false);
  } catch {
    setStatus("Server ናል መገናኘት አልተቻለም።", true);
  }
}
