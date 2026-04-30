// ===== Dashboard Logic =====

document.addEventListener('DOMContentLoaded', () => {
  setCurrentDate();
  renderStats();
  renderWeeklyChart();
  renderRecentSessions();
  renderProjects();
  renderClients();
});

function setCurrentDate() {
  const el = document.getElementById('current-date');
  if (el) el.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function renderStats() {
  const sessions = DB.getSessions();
  const projects = DB.getProjects();
  const clients = DB.getClients();

  // Month filter
  const now = new Date();
  const monthSessions = sessions.filter(s => {
    const d = new Date(s.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const totalHours = monthSessions.reduce((sum, s) => sum + Number(s.hours), 0);
  const totalEarnings = monthSessions.reduce((sum, s) => sum + getSessionAmount(s), 0);
  const activeProjects = projects.filter(p => p.status === 'active').length;
  const activeClients = clients.length;

  animateValue('total-hours', 0, totalHours, 800, v => v.toFixed(1) + 'h');
  animateValue('total-earnings', 0, totalEarnings, 900, v => formatCurrency(v));
  animateValue('active-projects', 0, activeProjects, 600, v => Math.round(v));
  animateValue('active-clients', 0, activeClients, 600, v => Math.round(v));

  // Changes
  document.querySelector('#stat-hours .stat-change').textContent = `↑ This month`;
  document.querySelector('#stat-earnings .stat-change').textContent = `↑ Billable income`;
  document.querySelector('#stat-projects .stat-change').textContent = `→ ${projects.length} total`;
  document.querySelector('#stat-clients .stat-change').textContent = `→ ${activeClients} total`;
}

function animateValue(id, from, to, duration, formatter) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = performance.now();
  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = formatter(from + (to - from) * eased);
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

function renderWeeklyChart() {
  const canvas = document.getElementById('weeklyChart');
  if (!canvas) return;

  // Build last 7 days labels + data
  const sessions = DB.getSessions();
  const days = [];
  const hoursData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    days.push(label);
    const dayHours = sessions
      .filter(s => s.date === dateStr)
      .reduce((sum, s) => sum + Number(s.hours), 0);
    hoursData.push(dayHours);
  }

  const ctx = canvas.getContext('2d');
  const W = canvas.parentElement.offsetWidth || 400;
  const H = 200;
  canvas.width = W;
  canvas.height = H;

  const maxVal = Math.max(...hoursData, 1);
  const padL = 36, padR = 16, padT = 16, padB = 32;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const barW = chartW / days.length * 0.5;
  const gap = chartW / days.length;

  // Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padT + (chartH / 4) * i;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
  }

  // Gradient fill
  const grad = ctx.createLinearGradient(0, padT, 0, padT + chartH);
  grad.addColorStop(0, 'rgba(108,99,255,0.8)');
  grad.addColorStop(1, 'rgba(108,99,255,0.1)');

  // Bars
  days.forEach((day, i) => {
    const x = padL + gap * i + gap / 2 - barW / 2;
    const barH = (hoursData[i] / maxVal) * chartH;
    const y = padT + chartH - barH;

    // Bar
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]);
    ctx.fill();

    // Label
    ctx.fillStyle = 'rgba(123,130,153,0.9)';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(day, x + barW / 2, H - 10);

    // Value on top
    if (hoursData[i] > 0) {
      ctx.fillStyle = 'rgba(232,234,246,0.8)';
      ctx.font = '10px Inter, sans-serif';
      ctx.fillText(hoursData[i].toFixed(1), x + barW / 2, y - 4);
    }
  });
}

function renderRecentSessions() {
  const container = document.getElementById('recent-sessions');
  if (!container) return;
  const sessions = DB.getSessions().slice(0, 5);
  if (sessions.length === 0) {
    container.innerHTML = '<div class="empty-state">No sessions logged yet.</div>';
    return;
  }
  container.innerHTML = sessions.map(s => {
    const proj = DB.getProjectById(s.projectId);
    const amount = getSessionAmount(s);
    return `
      <div class="session-item">
        <div class="session-dot"></div>
        <div class="session-info">
          <div class="session-project">${proj ? proj.name : 'Unknown'}</div>
          <div class="session-desc">${s.description}</div>
        </div>
        <div class="session-meta">
          <div class="session-hours">${formatHours(s.hours)}</div>
          <div class="session-amount">${formatCurrency(amount)}</div>
        </div>
      </div>`;
  }).join('');
}

function renderProjects() {
  const container = document.getElementById('projects-list');
  if (!container) return;
  const projects = DB.getProjects();
  if (projects.length === 0) {
    container.innerHTML = '<div class="empty-state">No projects yet.</div>';
    return;
  }
  container.innerHTML = projects.map(p => {
    const client = DB.getClientById(p.clientId);
    return `
      <div class="project-item">
        <div>
          <div class="project-name">${p.name}</div>
          <div class="project-client">${client ? client.name : ''}</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
          <span class="project-rate">${formatCurrency(p.rate)}/hr</span>
          <span class="status-badge status-badge--${p.status}">${p.status}</span>
        </div>
      </div>`;
  }).join('');
}

function renderClients() {
  const container = document.getElementById('clients-list');
  if (!container) return;
  const clients = DB.getClients();
  if (clients.length === 0) {
    container.innerHTML = '<div class="empty-state">No clients yet.</div>';
    return;
  }
  container.innerHTML = clients.map(c => {
    const projs = DB.getProjectsByClient(c.id);
    return `
      <div class="client-item">
        <div>
          <div class="client-name">${c.name}</div>
          <div class="client-email">${c.email}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:0.82rem;color:var(--accent-2);font-weight:600">${projs.length} project${projs.length !== 1 ? 's' : ''}</div>
        </div>
      </div>`;
  }).join('');
}

// ===== Modals =====
function openAddProjectModal() {
  // Populate client select
  const sel = document.getElementById('project-client-input');
  const clients = DB.getClients();
  sel.innerHTML = '<option value="">Select a client</option>' +
    clients.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  openModal('add-project-modal');
}

function openAddClientModal() {
  openModal('add-client-modal');
}

function handleAddProject(e) {
  e.preventDefault();
  const name = document.getElementById('project-name-input').value.trim();
  const clientId = document.getElementById('project-client-input').value;
  const rate = parseFloat(document.getElementById('project-rate-input').value);
  const status = document.getElementById('project-status-input').value;
  if (!name || !clientId || isNaN(rate)) return;
  DB.addProject({ name, clientId, rate, status });
  closeModal('add-project-modal');
  document.getElementById('add-project-form').reset();
  renderProjects();
  renderStats();
  showToast('Project added successfully!');
}

function handleAddClient(e) {
  e.preventDefault();
  const name = document.getElementById('client-name-input').value.trim();
  const email = document.getElementById('client-email-input').value.trim();
  const company = document.getElementById('client-company-input').value.trim();
  if (!name || !email) return;
  DB.addClient({ name, email, company });
  closeModal('add-client-modal');
  document.getElementById('add-client-form').reset();
  renderClients();
  renderStats();
  showToast('Client added successfully!');
}