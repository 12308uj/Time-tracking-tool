document.addEventListener('DOMContentLoaded', () => {
  const currentUser = DB.getCurrentUser();
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }

  // Update Sidebar User Profile
  const avatarEl = document.querySelector('.user-avatar');
  const nameEl = document.querySelector('.user-name');
  const roleEl = document.querySelector('.user-role');
  
  if (avatarEl && nameEl && roleEl) {
    avatarEl.textContent = currentUser.initials || currentUser.name.substring(0, 2).toUpperCase();
    nameEl.textContent = currentUser.name;
    roleEl.textContent = currentUser.role === 'admin' ? 'Administrator' : 'Freelancer';
  }

  // Add Logout Button to Sidebar
  const sidebarNav = document.querySelector('.sidebar-nav');
  if (sidebarNav) {
    const logoutBtn = document.createElement('a');
    logoutBtn.href = '#';
    logoutBtn.className = 'nav-item';
    logoutBtn.innerHTML = `
      <span class="nav-icon" style="color: var(--red);">🚪</span>
      <span class="nav-label" style="color: var(--red);">Logout</span>
    `;
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      DB.logout();
      window.location.href = 'login.html';
    });
    sidebarNav.appendChild(logoutBtn);
  }
});
