(function () {
  const API_BASE = '/api/projects';

    function getAuthHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    const token =
      localStorage.getItem('adminToken') ||
      localStorage.getItem('token') ||
      sessionStorage.getItem('adminToken') ||
      sessionStorage.getItem('token') ||
      '';
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      headers['x-admin-token'] = token;
    }
    if (isAdminLoggedIn()) {
      headers['x-user-role'] = 'ADMIN';
    }
    return headers;
  }
  function isAdminLoggedIn() {
    const keys = [
      'isAdmin',
      'adminLoggedIn',
      'role',
      'userRole',
      'adminToken',
      'token',
      'viola_admin',
      'authUser',
      'user',
    ];

    for (const k of keys) {
      const raw = localStorage.getItem(k) || sessionStorage.getItem(k);
      if (!raw) continue;
      const lower = String(raw).trim().toLowerCase();
      if (lower === 'true' || lower === '1' || lower === 'admin') return true;
      try {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          (parsed.isAdmin === true ||
            String(parsed.role || '').toLowerCase() === 'admin' ||
            String(parsed.user?.role || '').toLowerCase() === 'admin')
        ) {
          return true;
        }
      } catch (_) {}
    }

    if (document.body && (document.body.dataset.admin === 'true' || document.body.classList.contains('is-admin'))) {
      return true;
    }

    return false;
  }

  function getPagePalette() {
    const bodyStyle = getComputedStyle(document.body);
    const rootStyle = getComputedStyle(document.documentElement);

    const pickVar = (names) => {
      for (const n of names) {
        const v = (rootStyle.getPropertyValue(n) || bodyStyle.getPropertyValue(n) || '').trim();
        if (v) return v;
      }
      return '';
    };

    const bg =
      pickVar(['--bg-color', '--background', '--surface', '--bg', '--body-bg']) ||
      (bodyStyle.backgroundColor && bodyStyle.backgroundColor !== 'rgba(0, 0, 0, 0)' && bodyStyle.backgroundColor !== 'transparent'
        ? bodyStyle.backgroundColor
        : '#ffffff');

    const text =
      pickVar(['--text-color', '--color-text', '--foreground', '--text', '--ink']) ||
      bodyStyle.color ||
      '#111827';

    const accent =
      pickVar(['--primary-color', '--accent-color', '--primary', '--accent', '--btn-bg', '--brand-color']) ||
      text;

    const border =
      pickVar(['--border-color', '--border', '--muted-border']) ||
      'color-mix(in srgb, currentColor 18%, transparent)';

    const cardBg =
      pickVar(['--card-bg', '--surface-elevated', '--card-background']) ||
      'color-mix(in srgb, currentColor 4%, transparent)';

    return { bg, text, accent, border, cardBg };
  }

  function ensureContainer() {
    let container = document.getElementById('projects-manager-app');
    if (!container) {
      container = document.createElement('section');
      container.id = 'projects-manager-app';
      const main = document.querySelector('main') || document.body;
      main.appendChild(container);
    }
    return container;
  }

  function renderUI(root, palette, admin) {
    root.style.cssText = `max-width: 1100px; margin: 32px auto; padding: 20px; color: ${palette.text};`;

    const adminBlock = admin
      ? `
      <div style="background:${palette.cardBg};border:1px solid ${palette.border};border-radius:12px;padding:20px;margin-bottom:28px;">
        <h2 id="form-heading" style="margin-top:0;color:${palette.text};">Add New Project</h2>
        <form id="project-form" style="display:grid;gap:14px;">
          <input type="hidden" id="project-id" />
          <div>
            <label for="project-title" style="display:block;font-weight:600;margin-bottom:4px;">Project Title *</label>
            <input id="project-title" type="text" required placeholder="Project title" style="width:100%;padding:10px;border:1px solid ${palette.border};border-radius:8px;background:${palette.bg};color:${palette.text};" />
          </div>
          <div>
            <label for="project-tech" style="display:block;font-weight:600;margin-bottom:4px;">Tech Stack</label>
            <input id="project-tech" type="text" placeholder="Node.js, Express, MySQL" style="width:100%;padding:10px;border:1px solid ${palette.border};border-radius:8px;background:${palette.bg};color:${palette.text};" />
          </div>
          <div>
            <label for="project-url" style="display:block;font-weight:600;margin-bottom:4px;">Live / GitHub URL</label>
            <input id="project-url" type="url" placeholder="https://..." style="width:100%;padding:10px;border:1px solid ${palette.border};border-radius:8px;background:${palette.bg};color:${palette.text};" />
          </div>
          <div>
            <label for="project-desc" style="display:block;font-weight:600;margin-bottom:4px;">Description *</label>
            <textarea id="project-desc" rows="3" required placeholder="Project description..." style="width:100%;padding:10px;border:1px solid ${palette.border};border-radius:8px;background:${palette.bg};color:${palette.text};"></textarea>
          </div>
          <div>
            <label for="project-photo" style="display:block;font-weight:600;margin-bottom:4px;">Project Photo</label>
            <input id="project-photo" type="file" accept="image/*" style="color:${palette.text};" />
            <div style="margin-top:10px;">
              <img id="photo-preview" src="" alt="Preview" style="display:none;max-height:160px;border-radius:8px;border:1px solid ${palette.border};" />
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="submit" id="submit-btn" style="padding:10px 18px;background:${palette.accent};color:${palette.bg};border:1px solid ${palette.accent};border-radius:8px;cursor:pointer;font-weight:600;">Save Project</button>
            <button type="button" id="cancel-edit-btn" style="display:none;padding:10px 18px;background:transparent;color:${palette.text};border:1px solid ${palette.border};border-radius:8px;cursor:pointer;">Cancel Edit</button>
          </div>
          <p id="form-status" style="margin:0;font-size:14px;"></p>
        </form>
      </div>`
      : `
      <div style="background:${palette.cardBg};border:1px solid ${palette.border};border-radius:12px;padding:16px 20px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <span style="font-size:14px;">Admin login required to add, edit, or delete projects.</span>
        <a href="/admin-login.html" style="padding:8px 14px;background:${palette.accent};color:${palette.bg};text-decoration:none;border-radius:8px;font-weight:600;font-size:14px;">Admin Login</a>
      </div>`;

    root.innerHTML = `
      ${adminBlock}
      <div>
        <h3 style="color:${palette.text};">Projects</h3>
        <div id="projects-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:20px;"></div>
      </div>
    `;
  }

  let selectedBase64 = '';
  let cachedProjects = [];

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return String(str || '').replace(/"/g, '&quot;');
  }

  async function loadProjects(palette, admin) {
    const grid = document.getElementById('projects-grid');
    grid.innerHTML = '<p>Loading projects...</p>';
    try {
      const res = await fetch(API_BASE);
      const data = await res.json();
      cachedProjects = Array.isArray(data) ? data : [];

      if (cachedProjects.length === 0) {
        grid.innerHTML = '<p>No projects found yet.</p>';
        return;
      }

      grid.innerHTML = cachedProjects
        .map((p) => {
          const actions = admin
            ? `
              <button type="button" onclick="window.__editProject(${p.id})" style="padding:6px 10px;background:transparent;color:${palette.text};border:1px solid ${palette.border};border-radius:6px;cursor:pointer;font-size:13px;">Edit</button>
              <button type="button" onclick="window.__deleteProject(${p.id})" style="padding:6px 10px;background:${palette.accent};color:${palette.bg};border:1px solid ${palette.accent};border-radius:6px;cursor:pointer;font-size:13px;">Delete</button>
            `
            : '';

          return `
            <article style="border:1px solid ${palette.border};border-radius:12px;overflow:hidden;background:${palette.cardBg};display:flex;flex-direction:column;">
              ${
                p.image_url
                  ? `<img src="${escapeAttr(p.image_url)}" alt="${escapeHtml(p.title)}" style="width:100%;height:170px;object-fit:cover;" />`
                  : `<div style="width:100%;height:170px;border-bottom:1px solid ${palette.border};display:flex;align-items:center;justify-content:center;opacity:0.65;">No Image</div>`
              }
              <div style="padding:14px;flex:1;display:flex;flex-direction:column;">
                <h4 style="margin:0 0 6px;color:${palette.text};">${escapeHtml(p.title)}</h4>
                ${p.tech_stack ? `<small style="color:${palette.accent};font-weight:600;margin-bottom:8px;display:block;">${escapeHtml(p.tech_stack)}</small>` : ''}
                <p style="margin:0 0 12px;font-size:14px;opacity:0.9;flex:1;">${escapeHtml(p.description)}</p>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                  ${p.project_url ? `<a href="${escapeAttr(p.project_url)}" target="_blank" rel="noopener noreferrer" style="font-size:13px;color:${palette.accent};font-weight:600;">Visit</a>` : ''}
                  ${actions}
                </div>
              </div>
            </article>
          `;
        })
        .join('');
    } catch (err) {
      grid.innerHTML = `<p>Failed to load projects: ${escapeHtml(err.message)}</p>`;
    }
  }

  function resetForm() {
    const idEl = document.getElementById('project-id');
    if (!idEl) return;
    idEl.value = '';
    document.getElementById('project-title').value = '';
    document.getElementById('project-tech').value = '';
    document.getElementById('project-url').value = '';
    document.getElementById('project-desc').value = '';
    document.getElementById('project-photo').value = '';
    const preview = document.getElementById('photo-preview');
    preview.src = '';
    preview.style.display = 'none';
    selectedBase64 = '';
    document.getElementById('form-heading').textContent = 'Add New Project';
    document.getElementById('submit-btn').textContent = 'Save Project';
    document.getElementById('cancel-edit-btn').style.display = 'none';
  }

  window.__editProject = function (id) {
    if (!isAdminLoggedIn()) return;
    const project = cachedProjects.find((item) => item.id === id);
    if (!project) return;
    document.getElementById('project-id').value = project.id;
    document.getElementById('project-title').value = project.title || '';
    document.getElementById('project-tech').value = project.tech_stack || '';
    document.getElementById('project-url').value = project.project_url || '';
    document.getElementById('project-desc').value = project.description || '';
    selectedBase64 = '';

    const preview = document.getElementById('photo-preview');
    if (project.image_url) {
      preview.src = project.image_url;
      preview.style.display = 'block';
    } else {
      preview.src = '';
      preview.style.display = 'none';
    }

    document.getElementById('form-heading').textContent = `Edit Project #${project.id}`;
    document.getElementById('submit-btn').textContent = 'Update Project';
    document.getElementById('cancel-edit-btn').style.display = 'inline-block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window.__deleteProject = async function (id) {
    if (!isAdminLoggedIn()) return;
    if (!confirm('Delete this project?')) return;
    try {
      const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      await loadProjects(getPagePalette(), true);
    } catch (err) {
      alert(err.message);
    }
  };

  document.addEventListener('DOMContentLoaded', async () => {
    const palette = getPagePalette();
    const admin = isAdminLoggedIn();
    const root = ensureContainer();
    renderUI(root, palette, admin);

    if (admin) {
      const photoInput = document.getElementById('project-photo');
      const preview = document.getElementById('photo-preview');
      const form = document.getElementById('project-form');
      const cancelBtn = document.getElementById('cancel-edit-btn');
      const statusEl = document.getElementById('form-status');

      photoInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        selectedBase64 = await fileToBase64(file);
        preview.src = selectedBase64;
        preview.style.display = 'block';
      });

      cancelBtn.addEventListener('click', resetForm);

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!isAdminLoggedIn()) return;
        statusEl.textContent = 'Saving...';

        const id = document.getElementById('project-id').value;
        const payload = {
          title: document.getElementById('project-title').value,
          tech_stack: document.getElementById('project-tech').value,
          project_url: document.getElementById('project-url').value,
          description: document.getElementById('project-desc').value,
          image_data: selectedBase64 || undefined,
        };

        try {
          const res = await fetch(id ? `${API_BASE}/${id}` : API_BASE, {
            method: id ? 'PUT' : 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to save project');

          statusEl.textContent = id ? 'Project updated!' : 'Project added!';
          resetForm();
          await loadProjects(getPagePalette(), true);
        } catch (err) {
          statusEl.textContent = err.message;
        }
      });
    }

    await loadProjects(palette, admin);
  });
})();

