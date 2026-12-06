const API_BASE = "http://localhost:5000/api";

async function loadAdminDashboard() {
  const res = await fetch(`${API_BASE}/admin/dashboard`, {
    credentials: "include"
  });

  if (res.status === 401 || res.status === 403) {
    window.location.href = "admin-login.html";
    return;
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to load admin dashboard");
  }

  // Render stats, skills table (with icon_path img), and auditLogs table
  return data;
}