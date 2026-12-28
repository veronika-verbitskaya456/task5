import { apiRequest, showAlert } from "./api.js";

const alertBox = document.getElementById("authAlert");
const params = new URLSearchParams(window.location.search);

if (params.get("verified") === "1") {
  showAlert(alertBox, "Email confirmed!", "success");
}

function clearFieldErrors(form) {
  form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
  form.querySelectorAll(".invalid-feedback").forEach((el) => {
    el.textContent = "";
  });
}

function setFieldError(inputId, message) {
  const input = document.getElementById(inputId);
  const errorBox = document.getElementById(`${inputId}Error`);
  if (input) input.classList.add("is-invalid");
  if (errorBox) errorBox.textContent = message;
}

function attachLiveClear(form) {
  form.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", () => {
      input.classList.remove("is-invalid");
      const errorBox = document.getElementById(`${input.id}Error`);
      if (errorBox) errorBox.textContent = "";
    });
  });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const loginForm = document.getElementById("loginForm");
if (loginForm) {
  attachLiveClear(loginForm);

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearFieldErrors(loginForm);
    alertBox?.classList.add("d-none");

    const email = loginForm.email.value.trim();
    const password = loginForm.password.value;
    let hasError = false;

    if (!email) {
      setFieldError("email", "Please enter your email address");
      hasError = true;
    } else if (!isValidEmail(email)) {
      setFieldError("email", "Please enter a valid email address");
      hasError = true;
    }

    if (!password) {
      setFieldError("password", "Please enter your password");
      hasError = true;
    }

    if (hasError) return;

    try {
      await apiRequest("/api/users/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
    } catch (error) {
      if (error.message.toLowerCase().includes("blocked")) {
        showAlert(alertBox, error.message, "danger");
      } else {
        setFieldError("password", error.message);
      }
    }
  });
}

const registerForm = document.getElementById("registerForm");
if (registerForm) {
  attachLiveClear(registerForm);

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearFieldErrors(registerForm);
    alertBox?.classList.add("d-none");

    const name = registerForm.name.value.trim();
    const email = registerForm.email.value.trim();
    const password = registerForm.password.value;
    let hasError = false;

    if (!name) {
      setFieldError("name", "Please enter your name");
      hasError = true;
    }

    if (!email) {
      setFieldError("email", "Please enter your email address");
      hasError = true;
    } else if (!isValidEmail(email)) {
      setFieldError("email", "Please enter a valid email address");
      hasError = true;
    }

    if (!password) {
      setFieldError("password", "Password cannot be empty");
      hasError = true;
    }

    if (hasError) return;

    try {
      const data = await apiRequest("/api/users/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });
      if (data) {
        registerForm.reset();
        showAlert(alertBox, data.message, "success");
      }
    } catch (error) {
      if (error.message.toLowerCase().includes("exist") || error.message.toLowerCase().includes("email")) {
        setFieldError("email", error.message);
      } else {
        showAlert(alertBox, error.message, "danger");
      }
    }
  });
}

const forgotForm = document.getElementById("forgotForm");
if (forgotForm) {
  attachLiveClear(forgotForm);

  forgotForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearFieldErrors(forgotForm);
    alertBox?.classList.add("d-none");

    const email = forgotForm.email.value.trim();

    if (!email) {
      setFieldError("email", "Please enter your email address");
      return;
    }
    if (!isValidEmail(email)) {
      setFieldError("email", "Please enter a valid email address");
      return;
    }

    try {
      const data = await apiRequest("/api/users/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      if (data) {
        forgotForm.reset();
        showAlert(alertBox, data.message, "success");
      }
    } catch (error) {
      setFieldError("email", error.message);
    }
  });
}

const resetForm = document.getElementById("resetForm");
if (resetForm) {
  attachLiveClear(resetForm);
  const token = params.get("token");

  if (!token) {
    showAlert(alertBox, "Invalid or missing reset token", "danger");
  }

  resetForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearFieldErrors(resetForm);
    alertBox?.classList.add("d-none");

    const password = resetForm.password.value;
    if (!password) {
      setFieldError("password", "New password cannot be empty");
      return;
    }

    try {
      const data = await apiRequest("/api/users/reset-password", {
        method: "POST",
        skipRedirect: true,
        body: JSON.stringify({ token, password }),
      });
      if (data) {
        resetForm.reset();
        showAlert(alertBox, data.message, "success");
        setTimeout(() => {
          window.location.href = "/loginPage.html";
        }, 1500);
      }
    } catch (error) {
      setFieldError("password", error.message);
    }
  });
}
