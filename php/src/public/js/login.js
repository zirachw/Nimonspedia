document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("login-form");

  if (loginForm) {
    loginForm.addEventListener("submit", handleLoginSubmit);

    const passwordToggles = loginForm.querySelectorAll(".toggle-password");
    passwordToggles.forEach((toggle) => {
      toggle.addEventListener("click", togglePasswordVisibility);
    });
  }
});

function handleLoginSubmit(e) {
  e.preventDefault();

  const form = e.target;
  const submitButton = form.querySelector('button[type="submit"]');

  clearErrors(form);

  const validator = new Validator();
  const data = {
    email: form.querySelector('[name="email"]').value.trim(),
    password: form.querySelector('[name="password"]').value,
  };

  const result = validator.validate(data, {
    email: "required|email",
    password: "required",
  });

  if (!result.valid) {
    displayValidationErrors(result.errors);
    return;
  }

  setLoadingState(submitButton, true);

  const formData = new FormData(form);

  ajax("/api/login", {
    method: "POST",
    body: formData,
    onSuccess: function (data) {
      if (data.success) {
        window.location.href = data.redirect;
      } else {
        if (data.message) {
          showError("password", data.message);
        }
        setLoadingState(submitButton, false);
      }
    },
    onError: function (error) {
      setLoadingState(submitButton, false);
    },
  });
}

function togglePasswordVisibility(e) {
  const button = e.currentTarget;
  const passwordField =
    button.previousElementSibling ||
    button.parentElement.querySelector('input[type="password"], input[type="text"]');

  if (passwordField) {
    if (passwordField.type === "password") {
      passwordField.type = "text";
      button.textContent = "👁️";
    } else {
      passwordField.type = "password";
      button.textContent = "👁️‍🗨️";
    }
  }
}
