document.addEventListener('DOMContentLoaded', () => {
  const currentUser = DB.getCurrentUser();
  if (!currentUser || currentUser.role !== 'admin') {
    window.location.href = 'login.html';
    return;
  }

  // Set Profile
  document.getElementById('admin-avatar').textContent = currentUser.initials || 'AD';
  document.getElementById('admin-name').textContent = currentUser.name;

  // Set Date
  const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('current-date').textContent = new Date().toLocaleDateString('en-US', dateOptions);

  loadAdminData();
});

function loadAdminData() {
  const users = DB.getUsers();
  
  // Since Admin gets all records from DB methods, we can just call them
  // Wait, the DB methods getProjects() returns all if user is admin.
  // But wait, to show stats PER user, we need to manually read from localStorage 
  // or use the returned arrays.
  
  const allClients = JSON.parse(localStorage.getItem('ff_clients') || '[]');
  const allProjects = JSON.parse(localStorage.getItem('ff_projects') || '[]');
  const allSessions = JSON.parse(localStorage.getItem('ff_sessions') || '[]');
  const allInvoices = JSON.parse(localStorage.getItem('ff_invoices') || '[]');

  document.getElementById('sys-total-users').textContent = users.length;
  document.getElementById('sys-total-projects').textContent = allProjects.length;
  document.getElementById('sys-total-sessions').textContent = allSessions.length;
  document.getElementById('sys-total-invoices').textContent = allInvoices.length;

  const tbody = document.getElementById('users-tbody');
  tbody.innerHTML = '';

  if (users.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state">No users found.</td></tr>`;
    return;
  }

  users.forEach(user => {
    const userClients = allClients.filter(c => c.userId === user.id).length;
    const userProjects = allProjects.filter(p => p.userId === user.id).length;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <div class="user-profile-cell">
          <div class="user-avatar" style="width: 32px; height: 32px; font-size: 0.7rem;">${user.initials || 'U'}</div>
          <span><strong>${user.name}</strong></span>
        </div>
      </td>
      <td>${user.email}</td>
      <td><span class="role-badge ${user.role === 'admin' ? 'admin-badge' : 'user-badge'}">${user.role}</span></td>
      <td>${userClients}</td>
      <td>${userProjects}</td>
    `;
    tbody.appendChild(tr);
  });
}
