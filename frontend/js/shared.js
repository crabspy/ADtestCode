function getApiBase() {
  return `http://localhost:5000/api`;
}

function getToken() {
  return localStorage.getItem("token");
}

function getRole() {
  return localStorage.getItem("role");
}

function getUsername() {
  return localStorage.getItem("username");
}

function saveSession(token, role, username) {
  localStorage.setItem("token", token);
  localStorage.setItem("role", role);
  if (username) localStorage.setItem("username", username);
}

function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  localStorage.removeItem("username");
}

function logout() {
  clearSession();
  window.location.href = "login.html";
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    "Accept": "application/json",
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const apiBase = getApiBase();
  const response = await fetch(`${apiBase}${path}`, {
    cache: 'no-cache',
    headers,
    ...options
  });

  if (!response.ok) {
    let errorText;
    try {
      const body = await response.text();
      errorText = body || `Request failed: ${response.status}`;
    } catch {
      errorText = `Request failed: ${response.status}`;
    }
    console.error('API request failed', apiBase + path, response.status, errorText);
    throw new Error(errorText);
  }

  return response.status === 204 ? null : response.json();
}

function requireRole(requiredRole) {
  const role = getRole();
  if (!role || role !== requiredRole) {
    logout();
  }
}

function requireRoles(...roles) {
  const role = getRole();
  if (!role || !roles.includes(role)) {
    logout();
  }
}

function initSidebarNavigation() {
  const links = Array.from(document.querySelectorAll('.sidebar-nav a'));
  if (!links.length) return;

  const scrollToSection = (link) => {
    const target = document.querySelector(link.hash);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  links.forEach(link => {
    link.addEventListener('click', event => {
      links.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      if (link.hash) {
        event.preventDefault();
        scrollToSection(link);
      }
    });
  });

  const sections = Array.from(document.querySelectorAll('section[id]'));
  if (sections.length) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.target.id) return;
        const navLink = document.querySelector(`.sidebar-nav a[href="#${entry.target.id}"]`);
        if (!navLink) return;
        if (entry.isIntersecting) {
          links.forEach(l => l.classList.remove('active'));
          navLink.classList.add('active');
        }
      });
    }, { threshold: 0.35 });

    sections.forEach(section => observer.observe(section));
  }
}

document.addEventListener('DOMContentLoaded', initSidebarNavigation);

function showMessage(text, isError = false) {
  const message = document.getElementById("message");
  if (!message) {
    const toastContainer = document.getElementById("toastContainer");
    if (toastContainer) {
      const toast = document.createElement("div");
      toast.className = `toast toast-${isError ? "error" : "success"}`;
      toast.textContent = text;
      toastContainer.appendChild(toast);
      
      // Force layout and show transition
      setTimeout(() => toast.classList.add("show"), 10);
      
      // Auto remove toast
      setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
      }, 4000);
      return;
    }
    return;
  }
  message.textContent = text;
  message.style.background = isError ? "#dc2626" : "#16a34a";
  message.classList.add("show");
  setTimeout(() => message.classList.remove("show"), 3500);
}
