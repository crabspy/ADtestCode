document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");

  if (getToken()) {
    const role = getRole();
    if (role === "Admin") window.location.href = "admin.html";
    else if (role === "Staff") window.location.href = "staff.html";
    else if (role === "Customer") window.location.href = "customer.html";
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async event => {
      event.preventDefault();
      const payload = Object.fromEntries(new FormData(loginForm).entries());

      try {
        const result = await request("/auth/login", {
          method: "POST",
          body: JSON.stringify({ username: payload.username, password: payload.password })
        });

        saveSession(result.token, result.role, result.username || payload.username);
        showMessage(`Welcome, ${payload.username}! Redirecting...`);
        setTimeout(() => {
          if (result.role === "Admin") {
            window.location.href = "admin.html";
          } else if (result.role === "Staff") {
            window.location.href = "staff.html";
          } else {
            window.location.href = "customer.html";
          }
        }, 1000);
      } catch (err) {
        console.error('Login error', err);
        const message = err.message === "Failed to fetch"
          ? "Unable to reach the backend. Open pages from http://localhost:5003 and make sure the server is running."
          : err.message;
        showMessage(message, true);
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener("submit", async event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(registerForm).entries());

      try {
        await request("/auth/register", {
          method: "POST",
          body: JSON.stringify({
            username: data.username,
            email: data.email,
            password: data.password,
            role: data.role,
            fullName: data.fullName,
            phone: data.phone,
            address: data.address
          })
        });

        showMessage(`${data.role} registered successfully. Redirecting to login...`);
        registerForm.reset();
        setTimeout(() => {
          window.location.href = "login.html";
        }, 1500);
      } catch (err) {
        console.error('Register error', err);
        const message = err.message === "Failed to fetch"
          ? "Unable to reach the backend. Open pages from http://localhost:5003 and make sure the server is running."
          : err.message;
        showMessage(message, true);
      }
    });
  }
});