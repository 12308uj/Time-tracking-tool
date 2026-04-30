// ===== FreelanceFlow Data Layer =====
// All data is persisted in localStorage

const DB = {
  // ---- Auth & Users ----
  getUsers() {
    return JSON.parse(localStorage.getItem('ff_users') || '[]');
  },
  saveUsers(users) {
    localStorage.setItem('ff_users', JSON.stringify(users));
  },
  getCurrentUser() {
    return JSON.parse(localStorage.getItem('ff_current_user') || 'null');
  },
  login(email, password) {
    const users = this.getUsers();
    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
      localStorage.setItem('ff_current_user', JSON.stringify(user));
      return user;
    }
    return null;
  },
  logout() {
    localStorage.removeItem('ff_current_user');
  },
  addUser(user) {
    const users = this.getUsers();
    user.id = 'u_' + Date.now();
    users.push(user);
    this.saveUsers(users);
    return user;
  },

  // ---- Clients ----
  getClients() {
    const user = this.getCurrentUser();
    if (!user) return [];
    const clients = JSON.parse(localStorage.getItem('ff_clients') || '[]');
    if (user.role === 'admin') return clients;
    return clients.filter(c => c.userId === user.id);
  },
  saveClients(clients) {
    localStorage.setItem('ff_clients', JSON.stringify(clients));
  },
  addClient(client) {
    const clients = JSON.parse(localStorage.getItem('ff_clients') || '[]');
    client.id = 'c_' + Date.now();
    client.createdAt = new Date().toISOString();
    client.userId = this.getCurrentUser().id;
    clients.push(client);
    this.saveClients(clients);
    return client;
  },
  getClientById(id) {
    return this.getClients().find(c => c.id === id) || null;
  },

  // ---- Projects ----
  getProjects() {
    const user = this.getCurrentUser();
    if (!user) return [];
    const projects = JSON.parse(localStorage.getItem('ff_projects') || '[]');
    if (user.role === 'admin') return projects;
    return projects.filter(p => p.userId === user.id);
  },
  saveProjects(projects) {
    localStorage.setItem('ff_projects', JSON.stringify(projects));
  },
  addProject(project) {
    const projects = JSON.parse(localStorage.getItem('ff_projects') || '[]');
    project.id = 'p_' + Date.now();
    project.createdAt = new Date().toISOString();
    project.userId = this.getCurrentUser().id;
    projects.push(project);
    this.saveProjects(projects);
    return project;
  },
  getProjectById(id) {
    return this.getProjects().find(p => p.id === id) || null;
  },
  getProjectsByClient(clientId) {
    return this.getProjects().filter(p => p.clientId === clientId);
  },

  // ---- Sessions ----
  getSessions() {
    const user = this.getCurrentUser();
    if (!user) return [];
    const sessions = JSON.parse(localStorage.getItem('ff_sessions') || '[]');
    if (user.role === 'admin') return sessions;
    return sessions.filter(s => s.userId === user.id);
  },
  saveSessions(sessions) {
    localStorage.setItem('ff_sessions', JSON.stringify(sessions));
  },
  addSession(session) {
    const sessions = JSON.parse(localStorage.getItem('ff_sessions') || '[]');
    session.id = 's_' + Date.now();
    session.createdAt = new Date().toISOString();
    session.invoiced = false;
    session.userId = this.getCurrentUser().id;
    sessions.unshift(session);
    this.saveSessions(sessions);
    return session;
  },
  deleteSession(id) {
    const allSessions = JSON.parse(localStorage.getItem('ff_sessions') || '[]');
    const sessions = allSessions.filter(s => s.id !== id);
    this.saveSessions(sessions);
  },
  getSessionsByProject(projectId) {
    return this.getSessions().filter(s => s.projectId === projectId);
  },
  markSessionsInvoiced(ids) {
    const allSessions = JSON.parse(localStorage.getItem('ff_sessions') || '[]');
    const sessions = allSessions.map(s => {
      if (ids.includes(s.id)) s.invoiced = true;
      return s;
    });
    this.saveSessions(sessions);
  },

  // ---- Invoices ----
  getInvoices() {
    const user = this.getCurrentUser();
    if (!user) return [];
    const invoices = JSON.parse(localStorage.getItem('ff_invoices') || '[]');
    if (user.role === 'admin') return invoices;
    return invoices.filter(i => i.userId === user.id);
  },
  saveInvoices(invoices) {
    localStorage.setItem('ff_invoices', JSON.stringify(invoices));
  },
  addInvoice(invoice) {
    const invoices = JSON.parse(localStorage.getItem('ff_invoices') || '[]');
    const num = invoices.length + 1;
    invoice.id = 'inv_' + Date.now();
    invoice.number = 'INV-' + String(num).padStart(4, '0');
    invoice.createdAt = new Date().toISOString();
    invoice.status = 'draft';
    invoice.userId = this.getCurrentUser().id;
    invoices.unshift(invoice);
    this.saveInvoices(invoices);
    return invoice;
  },
  updateInvoiceStatus(id, status) {
    const allInvoices = JSON.parse(localStorage.getItem('ff_invoices') || '[]');
    const invoices = allInvoices.map(inv => {
      if (inv.id === id) inv.status = status;
      return inv;
    });
    this.saveInvoices(invoices);
  },
  deleteInvoice(id) {
    const allInvoices = JSON.parse(localStorage.getItem('ff_invoices') || '[]');
    const invoices = allInvoices.filter(inv => inv.id !== id);
    this.saveInvoices(invoices);
  },

  // ---- Seed Demo Data ----
  seedDemoData() {
    if (this.getUsers().length > 0) return; // already seeded

    const admin = this.addUser({ name: 'Admin User', email: 'admin@freelanceflow.com', password: 'password', role: 'admin', initials: 'AD' });
    const user1 = this.addUser({ name: 'John Doe', email: 'john@example.com', password: 'password', role: 'user', initials: 'JD' });
    
    // Temporarily set current user to seed user data
    localStorage.setItem('ff_current_user', JSON.stringify(user1));

    const c1 = this.addClient({ name: 'Acme Corp', email: 'billing@acme.com', company: 'Acme Corporation' });
    const c2 = this.addClient({ name: 'Nova Studio', email: 'hello@novastudio.io', company: 'Nova Studio LLC' });

    const p1 = this.addProject({ name: 'Website Redesign', clientId: c1.id, rate: 85, status: 'active' });
    const p2 = this.addProject({ name: 'Mobile App UI', clientId: c1.id, rate: 95, status: 'active' });
    const p3 = this.addProject({ name: 'Brand Identity', clientId: c2.id, rate: 75, status: 'on-hold' });

    const today = new Date();
    const fmt = (d) => d.toISOString().split('T')[0];
    const daysAgo = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return fmt(d); };

    this.addSession({ projectId: p1.id, description: 'Homepage layout & hero section', date: daysAgo(0), hours: 3.5 });
    this.addSession({ projectId: p1.id, description: 'Navigation & responsive fixes', date: daysAgo(1), hours: 2.0 });
    this.addSession({ projectId: p2.id, description: 'Onboarding flow screens', date: daysAgo(1), hours: 4.0 });
    this.addSession({ projectId: p1.id, description: 'Footer & contact form', date: daysAgo(2), hours: 1.5 });
    this.addSession({ projectId: p3.id, description: 'Logo concepts & color palette', date: daysAgo(3), hours: 5.0 });
    this.addSession({ projectId: p2.id, description: 'Dashboard screens', date: daysAgo(4), hours: 3.0 });
    this.addSession({ projectId: p1.id, description: 'SEO meta & performance audit', date: daysAgo(5), hours: 2.5 });
    
    // Clear current user after seeding
    localStorage.removeItem('ff_current_user');
  }
};

// ===== Utility Helpers =====
function formatCurrency(amount) {
  return '$' + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatHours(hours) {
  return Number(hours).toFixed(2) + ' hrs';
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getSessionAmount(session) {
  const project = DB.getProjectById(session.projectId);
  if (!project) return 0;
  return session.hours * project.rate;
}

function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.innerHTML = (type === 'success' ? '✅' : '❌') + ' ' + message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

// Seed on first load
DB.seedDemoData();