function showError(fieldName, message) {
  const errorElement = document.getElementById(`${fieldName}-error`);
  const inputElement =
    document.getElementById(fieldName) || document.querySelector(`[name="${fieldName}"]`);

  if (errorElement) {
    errorElement.textContent = message;
  }

  if (inputElement) {
    inputElement.classList.add("error");
  }
}

function clearError(fieldName) {
  const errorElement = document.getElementById(`${fieldName}-error`);
  const inputElement =
    document.getElementById(fieldName) || document.querySelector(`[name="${fieldName}"]`);

  if (errorElement) {
    errorElement.textContent = "";
  }

  if (inputElement) {
    inputElement.classList.remove("error");
  }
}

function clearErrors(form) {
  const errorElements = form.querySelectorAll(".error-message");
  errorElements.forEach((el) => (el.textContent = ""));

  const inputElements = form.querySelectorAll(".error");
  inputElements.forEach((el) => el.classList.remove("error"));
}

function setLoadingState(button, isLoading) {
  if (isLoading) {
    button.classList.add("loading");
    button.disabled = true;
    const originalText = button.textContent;
    button.setAttribute("data-original-text", originalText);
    button.textContent = "Loading...";
  } else {
    button.classList.remove("loading");
    button.disabled = false;
    const originalText = button.getAttribute("data-original-text");
    if (originalText) {
      button.textContent = originalText;
    }
  }
}

function displayValidationErrors(errors) {
  for (const field in errors) {
    const errorMessages = errors[field];
    if (Array.isArray(errorMessages) && errorMessages.length > 0) {
      showError(field, errorMessages[0]);
    } else if (typeof errorMessages === "string") {
      showError(field, errorMessages);
    }
  }
}
