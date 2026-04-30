// ===== Time Tracker Logic =====

let timerInterval = null;
let timerSeconds = 0;
let timerRunning = false;
let timerPaused = false;

document.addEventListener('DOMContentLoaded', () => {
  setCurrentDate();
  populateProjectSelects();
  setDefaultDate();
  setDefaultFilterMonth();
  renderSessionsTable();
});

function setCurrentDate() {
  const el = document.getElementById('current-date');
  if (el) el.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function setDefaultDate() {
  const el = document.getElementById('manual-date');
  if (el) el.value = new Date().toISOString().split('T')[0];
}

function setDefaultFilterMonth() {
  const el = document.getElementById('filter-month');
  if (el) {
    const now = new Date();
    el.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }
}

function populateProjectSelects() {
  const projects = DB.getProjects();
  const sel1 = document.getElementById('timer-project-select');
  const sel2 = document.getElementById('manual-project-select');
  const sel3 = document.getElementById('filter-project');
  
  if (projects.length === 0) {
    const clients = DB.getClients();
    let msg = clients.length === 0 ? 'Go to Dashboard to add a Client & Project' : 'Go to Dashboard to add a Project';
    
    const opts = `<option value="">${msg}</option>`;
    if (sel1) { sel1.innerHTML = opts; sel1.disabled = true; }
    if (sel2) { sel2.innerHTML = opts; sel2.disabled = true; }
    if (sel3) { sel3.innerHTML = opts; sel3.disabled = true; }
    
    // Disable Start button
    const startBtn = document.getElementById('timer-start-btn');
    if (startBtn) {
      startBtn.disabled = true;
      startBtn.style.opacity = '0.5';
      startBtn.style.cursor = 'not-allowed';
      startBtn.title = msg;
    }
    return;
  }

  // Normal population
  if (sel1) sel1.disabled = false;
  if (sel2) sel2.disabled = false;
  if (sel3) sel3.disabled = false;

  const opts = '<option value="">Select project…</option>' +
    projects.map(p => {
      const c = DB.getClientById(p.clientId);
      return `<option value="${p.id}">${p.name}${c ? ' — ' + c.name : ''}</option>`;
    }).join('');

  if (sel1) sel1.innerHTML = opts;
  if (sel2) sel2.innerHTML = opts;
  if (sel3) {
    sel3.innerHTML = '<option value="">All Projects</option>' +
      projects.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
  }
  
  // Ensure start button is enabled
  const startBtn = document.getElementById('timer-start-btn');
  if (startBtn) {
    startBtn.disabled = false;
    startBtn.style.opacity = '1';
    startBtn.style.cursor = 'pointer';
    startBtn.title = '';
  }
}

// ===== Timer =====
function startTimer() {
  if (timerRunning) return;

  const projects = DB.getProjects();
  if (projects.length === 0) {
    showToast('Please create a client and project first in the Dashboard.', 'error');
    return;
  }

  // Require selecting a project before starting
  const projectId = document.getElementById('timer-project-select').value;
  if (!projectId) {
    showToast('Please select a project before starting the timer.', 'error');
    return;
  }

  timerRunning = true;
  timerPaused = false;

  document.getElementById('timer-start-btn').style.display = 'none';
  document.getElementById('timer-pause-btn').style.display = 'inline-flex';
  document.getElementById('timer-stop-btn').style.display = 'inline-flex';

  timerInterval = setInterval(() => {
    timerSeconds++;
    updateTimerDisplay();
    updateRingProgress();
  }, 1000);
}

function pauseTimer() {
  if (!timerRunning) return;
  if (!timerPaused) {
    clearInterval(timerInterval);
    timerPaused = true;
    timerRunning = false;
    document.getElementById('timer-pause-btn').innerHTML = '<span class="timer-btn-icon">▶</span> Resume';
  } else {
    startTimer();
    document.getElementById('timer-pause-btn').innerHTML = '<span class="timer-btn-icon">⏸</span> Pause';
  }
}

function stopTimer() {
  clearInterval(timerInterval);
  timerRunning = false;
  timerPaused = false;

  const hours = timerSeconds / 3600;
  if (hours < 0.01) {
    showToast('Session too short to log.', 'error');
    resetTimer();
    return;
  }

  const projectId = document.getElementById('timer-project-select').value;
  const description = document.getElementById('timer-desc-input').value.trim() || 'Tracked session';

  if (!projectId) {
    showToast('Please select a project before stopping.', 'error');
    return;
  }

  const date = new Date().toISOString().split('T')[0];
  DB.addSession({ projectId, description, date, hours: parseFloat(hours.toFixed(4)) });

  showToast(`Session logged: ${formatHours(hours)}`);
  resetTimer();
  renderSessionsTable();
}

function resetTimer() {
  timerSeconds = 0;
  updateTimerDisplay();
  updateRingProgress();
  document.getElementById('timer-start-btn').style.display = 'inline-flex';
  document.getElementById('timer-pause-btn').style.display = 'none';
  document.getElementById('timer-stop-btn').style.display = 'none';
  document.getElementById('timer-pause-btn').innerHTML = '<span class="timer-btn-icon">⏸</span> Pause';
  document.getElementById('timer-desc-input').value = '';
}

function updateTimerDisplay() {
  const h = Math.floor(timerSeconds / 3600);
  const m = Math.floor((timerSeconds % 3600) / 60);
  const s = timerSeconds % 60;
  document.getElementById('timer-display').textContent =
    [h, m, s].map(v => String(v).padStart(2, '0')).join(':');
}

function updateRingProgress() {
  const ring = document.getElementById('timer-ring-progress');
  if (!ring) return;
  // Ring fills every 3600s (1 hour)
  const max = 3600;
  const fraction = Math.min(timerSeconds % max / max, 1);
  const circumference = 553;
  ring.style.strokeDashoffset = circumference - fraction * circumference;
}

// ===== Manual Entry =====
function handleManualEntry(e) {
  e.preventDefault();
  const projectId = document.getElementById('manual-project-select').value;
  const description = document.getElementById('manual-desc').value.trim();
  const date = document.getElementById('manual-date').value;
  const hours = parseFloat(document.getElementById('manual-hours').value);

  if (!projectId || !description || !date || isNaN(hours) || hours <= 0) {
    showToast('Please fill all fields correctly.', 'error');
    return;
  }

  DB.addSession({ projectId, description, date, hours });
  document.getElementById('manual-entry-form').reset();
  setDefaultDate();
  showToast('Entry added successfully!');
  renderSessionsTable();
}

// ===== Sessions Table =====
function filterSessions() {
  renderSessionsTable();
}

function renderSessionsTable() {
  const tbody = document.getElementById('sessions-tbody');
  if (!tbody) return;

  const filterProject = document.getElementById('filter-project')?.value || '';
  const filterMonth = document.getElementById('filter-month')?.value || '';

  let sessions = DB.getSessions();

  if (filterProject) sessions = sessions.filter(s => s.projectId === filterProject);
  if (filterMonth) {
    const [yr, mo] = filterMonth.split('-');
    sessions = sessions.filter(s => {
      const d = new Date(s.date);
      return d.getFullYear() === parseInt(yr) && (d.getMonth() + 1) === parseInt(mo);
    });
  }

  if (sessions.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-td">No entries found.</td></tr>';
    updateTotals([], 0, 0);
    return;
  }

  let totalHours = 0, totalAmount = 0;

  tbody.innerHTML = sessions.map(s => {
    const proj = DB.getProjectById(s.projectId);
    const client = proj ? DB.getClientById(proj.clientId) : null;
    const amount = getSessionAmount(s);
    totalHours += Number(s.hours);
    totalAmount += amount;
    return `
      <tr>
        <td>${formatDate(s.date)}</td>
        <td>
          <div style="font-weight:600">${proj ? proj.name : 'Unknown'}</div>
          <div style="font-size:0.75rem;color:var(--text-muted)">${client ? client.name : ''}</div>
        </td>
        <td>${s.description}</td>
        <td style="font-weight:600;color:var(--accent-2)">${formatHours(s.hours)}</td>
        <td style="color:var(--green);font-weight:600">${formatCurrency(amount)}</td>
        <td>
          <button class="btn-icon" onclick="deleteEntry('${s.id}')" title="Delete">🗑</button>
        </td>
      </tr>`;
  }).join('');

  updateTotals(sessions, totalHours, totalAmount);
}

function updateTotals(sessions, hours, amount) {
  const durEl = document.getElementById('total-duration');
  const amtEl = document.getElementById('total-amount');
  if (durEl) durEl.textContent = formatHours(hours);
  if (amtEl) amtEl.textContent = formatCurrency(amount);
}

function deleteEntry(id) {
  if (!confirm('Delete this time entry?')) return;
  DB.deleteSession(id);
  renderSessionsTable();
  showToast('Entry deleted.');
}