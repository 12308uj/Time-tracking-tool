let isSignUpMode = false;

document.addEventListener('DOMContentLoaded', () => {
  const currentUser = DB.getCurrentUser();
  if (currentUser) {
    if (currentUser.role === 'admin') {
      window.location.href = 'admin.html';
    } else {
      window.location.href = 'index.html';
    }
  }

  const loginForm = document.getElementById('login-form');
  const errorDiv = document.getElementById('login-error');
  const toggleLink = document.getElementById('toggle-link');
  const toggleText = document.getElementById('toggle-text');
  const nameGroup = document.getElementById('name-group');
  const submitBtn = document.getElementById('submit-btn');
  const nameInput = document.getElementById('name');
  
  toggleLink.addEventListener('click', (e) => {
    e.preventDefault();
    isSignUpMode = !isSignUpMode;
    
    if (isSignUpMode) {
      nameGroup.style.display = 'flex';
      nameInput.required = true;
      submitBtn.textContent = 'Sign Up';
      toggleText.innerHTML = `Already have an account? <a href="#" id="toggle-link">Sign In</a>`;
      document.querySelector('.login-subtitle').textContent = 'Create a new account to get started.';
    } else {
      nameGroup.style.display = 'none';
      nameInput.required = false;
      submitBtn.textContent = 'Sign In';
      toggleText.innerHTML = `Don't have an account? <a href="#" id="toggle-link">Sign Up</a>`;
      document.querySelector('.login-subtitle').textContent = 'Welcome back. Please login to your account.';
    }
    
    // Re-attach listener since innerHTML replaced it
    document.getElementById('toggle-link').addEventListener('click', arguments.callee);
  });

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (isSignUpMode) {
      const name = document.getElementById('name').value.trim();
      const existingUsers = DB.getUsers();
      
      if (existingUsers.find(u => u.email === email)) {
        errorDiv.textContent = 'User with this email already exists!';
        errorDiv.style.display = 'block';
        setTimeout(() => { errorDiv.style.display = 'none'; }, 3000);
        return;
      }
      
      const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0,2) || 'U';
      const newUser = DB.addUser({ name, email, password, role: 'user', initials });
      
      // Auto login after sign up
      DB.login(email, password);
      window.location.href = 'index.html';
      
    } else {
      const user = DB.login(email, password);
      if (user) {
        if (user.role === 'admin') {
          window.location.href = 'admin.html';
        } else {
          window.location.href = 'index.html';
        }
      } else {
        errorDiv.textContent = 'Invalid email or password';
        errorDiv.style.display = 'block';
        setTimeout(() => { errorDiv.style.display = 'none'; }, 3000);
      }
    }
  });
});

function fillDemo(email, password) {
  if (isSignUpMode) {
    document.getElementById('toggle-link').click(); // Switch to login mode
  }
  document.getElementById('email').value = email;
  document.getElementById('password').value = password;
}
