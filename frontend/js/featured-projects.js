(function () {
  const API_URL = '/api/projects';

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

  function findOrCreateTarget(palette) {
    const selectors = [
      '#featured-projects-grid',
      '#featured-projects',
      '.featured-projects-grid',
      '#projects-list',
      '#projects-grid',
    ];

    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }

    const section = document.createElement('section');
    section.id = 'featured-projects-section';
    section.style.cssText = `max-width: 1100px; margin: 48px auto; padding: 0 20px; color: ${palette.text};`;
    section.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px;">
        <h2 style="margin:0;color:${palette.text};">Featured Projects</h2>
        <a href="/projects.html" style="text-decoration:none;font-weight:600;color:${palette.accent};">View All Projects &rarr;</a>
      </div>
      <div id="featured-projects-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:20px;"></div>
    `;

    const footer = document.querySelector('footer');
    if (footer && footer.parentNode) {
      footer.parentNode.insertBefore(section, footer);
    } else {
      document.body.appendChild(section);
    }

    return document.getElementById('featured-projects-grid');
  }

  function renderCards(target, projects, palette) {
    if (!Array.isArray(projects) || projects.length === 0) {
      target.innerHTML = '<p style="opacity:0.75;">No featured projects available yet.</p>';
      return;
    }

    const featuredOnly = projects.filter((p) => Number(p.featured) === 1);
    const itemsToShow = (featuredOnly.length > 0 ? featuredOnly : projects).slice(0, 6);

    target.innerHTML = itemsToShow
      .map((p) => {
        const link = p.project_url || p.live_url || p.repo_url || '';
        return `
          <article style="border:1px solid ${palette.border};border-radius:12px;overflow:hidden;background:${palette.cardBg};display:flex;flex-direction:column;">
            ${
              p.image_url
                ? `<img src="${escapeAttr(p.image_url)}" alt="${escapeHtml(p.title)}" style="width:100%;height:180px;object-fit:cover;" />`
                : `<div style="width:100%;height:180px;border-bottom:1px solid ${palette.border};display:flex;align-items:center;justify-content:center;opacity:0.65;">No Image</div>`
            }
            <div style="padding:16px;flex:1;display:flex;flex-direction:column;">
              <h3 style="margin:0 0 6px;font-size:18px;color:${palette.text};">${escapeHtml(p.title)}</h3>
              ${p.tech_stack ? `<small style="color:${palette.accent};font-weight:600;margin-bottom:8px;display:block;">${escapeHtml(p.tech_stack)}</small>` : ''}
              <p style="margin:0 0 14px;font-size:14px;line-height:1.5;opacity:0.9;flex:1;">${escapeHtml(p.description)}</p>
              ${
                link
                  ? `<a href="${escapeAttr(link)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;text-decoration:none;font-weight:600;font-size:14px;color:${palette.accent};">Open Project &rarr;</a>`
                  : ''
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const palette = getPagePalette();
    const target = findOrCreateTarget(palette);
    target.innerHTML = '<p>Loading projects...</p>';

    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      renderCards(target, data, palette);
    } catch (err) {
      target.innerHTML = `<p>Could not load projects: ${escapeHtml(err.message)}</p>`;
    }
  });
})();
