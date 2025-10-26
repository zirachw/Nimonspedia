document.addEventListener("DOMContentLoaded", () => {
  const registerForm = document.getElementById("register-form");
  if (!registerForm) return;

  let currentStep = 1;
  let selectedRole = null;
  let quillEditor = null;
  let imageCropper = null;
  let croppedImageFile = null;

  const roleCards = document.querySelectorAll(".role-card");
  roleCards.forEach((card) => {
    card.addEventListener("click", function () {
      selectedRole = this.getAttribute("data-role");
      document.getElementById("role").value = selectedRole;

      roleCards.forEach((c) => c.classList.remove("selected"));
      this.classList.add("selected");

      setTimeout(() => {
        goToStep(2);
      }, 300);
    });
  });

  const passwordToggles = registerForm.querySelectorAll(".toggle-password");
  passwordToggles.forEach((toggle) => {
    toggle.addEventListener("click", function () {
      const input = this.previousElementSibling;
      if (input.type === "password") {
        input.type = "text";
        this.textContent = "👁️";
      } else {
        input.type = "password";
        this.textContent = "👁️‍🗨️";
      }
    });
  });

  const passwordField = registerForm.querySelector('[name="password"]');
  if (passwordField) {
    passwordField.addEventListener("input", function () {
      updatePasswordStrength(this.value);

      const confirmField = registerForm.querySelector('[name="password_confirmation"]');
      if (confirmField && confirmField.value) {
        if (this.value !== confirmField.value) {
          showError("password_confirmation", "Passwords do not match");
        } else {
          clearError("password_confirmation");
        }
      }
    });
  }

  const confirmField = registerForm.querySelector('[name="password_confirmation"]');
  if (confirmField && passwordField) {
    confirmField.addEventListener("input", function () {
      if (this.value && passwordField.value !== this.value) {
        showError("password_confirmation", "Passwords do not match");
      } else {
        clearError("password_confirmation");
      }
    });
  }

  const storeNameField = registerForm.querySelector('[name="store_name"]');
  if (storeNameField) {
    const charCounter = registerForm.querySelector(".char-counter");
    storeNameField.addEventListener("input", function () {
      if (charCounter) {
        charCounter.textContent = `${this.value.length}/100`;
      }
    });
  }

  const logoField = registerForm.querySelector('[name="store_logo"]');
  const btnEditLogo = document.getElementById("btnEditLogo");
  const logoPreviewImg = document.getElementById("logoPreviewImg");

  if (logoField && btnEditLogo) {
    imageCropper = new ImageCropper({
      targetWidth: 400,
      targetHeight: 400,
      aspectRatio: 1,
      onSave: function (file, dataUrl) {
        croppedImageFile = file;
        showCroppedPreview(dataUrl);
      },
      onCancel: function () {
        // "Remove Image" button clicked - reset to placeholder
        logoField.value = "";
        croppedImageFile = null;
        resetLogoToPlaceholder();
      },
      onClose: function () {
        // X button clicked - keep current state, don't save changes
        logoField.value = "";
      },
    });

    btnEditLogo.addEventListener("click", function () {
      logoField.click();
    });

    logoField.addEventListener("change", function (e) {
      const file = e.target.files[0];
      if (file) {
        imageCropper.open(file);
      }
    });
  }
  const btnPrev = registerForm.querySelector(".btn-prev");
  const btnNext = registerForm.querySelector(".btn-next");

  if (btnPrev) {
    btnPrev.addEventListener("click", () => {
      if (currentStep > 1) {
        if (currentStep === 2) {
          clearFormData();
        }
        goToStep(currentStep - 1);
      }
    });
  }

  if (btnNext) {
    btnNext.addEventListener("click", () => {
      if (validateCurrentStep()) {
        const maxStep = selectedRole === "SELLER" ? 3 : 2;
        if (currentStep < maxStep) {
          goToStep(currentStep + 1);
        }
      }
    });
  }

  registerForm.addEventListener("submit", handleRegisterSubmit);

  function goToStep(step) {
    const stepContents = registerForm.querySelectorAll(".step-content");
    stepContents.forEach((content, index) => {
      content.classList.remove("active");
      if (index + 1 === step) {
        content.classList.add("active");
      }
    });

    currentStep = step;

    if (step === 1) {
      selectedRole = null;
      document.getElementById("role").value = "";
      roleCards.forEach((c) => c.classList.remove("selected"));
    }

    const progressIndicator = registerForm.querySelector(".progress-indicator");
    if (progressIndicator) {
      const maxStep = selectedRole === "SELLER" ? 3 : 2;
      let progressText = "";
      for (let i = 1; i <= maxStep; i++) {
        progressText += i <= currentStep ? "● " : "○ ";
      }
      progressIndicator.textContent = progressText.trim();
    }

    const formNavigation = registerForm.querySelector(".form-navigation");
    if (formNavigation) {
      formNavigation.style.display = currentStep === 1 ? "none" : "flex";
    }

    if (btnPrev) btnPrev.style.display = currentStep === 1 ? "none" : "block";

    const maxStep = selectedRole === "SELLER" ? 3 : 2;
    if (btnNext) {
      btnNext.style.display = currentStep >= maxStep ? "none" : "block";
      btnNext.disabled = currentStep >= maxStep;
    }
    if (btnPrev) {
      btnPrev.disabled = currentStep === 1;
    }

    const btnSubmit = registerForm.querySelector(".btn-submit");
    if (btnSubmit) btnSubmit.style.display = currentStep >= maxStep ? "block" : "none";

    if (step === 3 && selectedRole === "SELLER") {
      const editorElement = document.getElementById("store-description-editor");
      if (editorElement && typeof initRichTextEditor === "function") {
        if (!quillEditor && !editorElement.classList.contains("ql-container")) {
          quillEditor = initRichTextEditor("store-description-editor", {
            placeholder: "Describe your store...",
          });
        } else if (!quillEditor && editorElement.querySelector(".ql-editor")) {
          quillEditor = editorElement.__quill;
        }
      }
    }
  }

  function validateCurrentStep() {
    clearErrors(registerForm);

    if (currentStep === 2) {
      const validator = new Validator();
      const data = {
        full_name: registerForm.querySelector('[name="full_name"]').value.trim(),
        email: registerForm.querySelector('[name="email"]').value.trim(),
        password: registerForm.querySelector('[name="password"]').value,
        password_confirmation: registerForm.querySelector('[name="password_confirmation"]').value,
        address: registerForm.querySelector('[name="address"]').value.trim(),
      };

      const result = validator.validate(data, {
        full_name: "required|min:3|max:100",
        email: "required|email",
        password: "required|strongPassword",
        password_confirmation: "required",
        address: "required",
      });

      if (!result.valid) {
        displayValidationErrors(result.errors);
        return false;
      }

      if (data.password !== data.password_confirmation) {
        showError("password_confirmation", "Passwords do not match");
        return false;
      }
    }

    if (currentStep === 3 && selectedRole === "SELLER") {
      const validator = new Validator();
      const storeName = registerForm.querySelector('[name="store_name"]').value.trim();
      const logoFile = registerForm.querySelector('[name="store_logo"]').files[0];

      const data = {
        store_name: storeName,
      };

      const result = validator.validate(data, {
        store_name: "required|max:100",
      });

      if (!result.valid) {
        displayValidationErrors(result.errors);
        return false;
      }

      if (logoFile) {
        const fileValidator = new Validator();
        const fileResult = fileValidator.validate(
          { store_logo: logoFile },
          {
            store_logo: "fileType:jpg,jpeg,png,gif|fileSize:2",
          }
        );

        if (!fileResult.valid) {
          displayValidationErrors(fileResult.errors);
          return false;
        }
      }
    }

    return true;
  }

  function handleRegisterSubmit(e) {
    e.preventDefault();

    if (!validateCurrentStep()) {
      return;
    }

    const submitButton = registerForm.querySelector(".btn-submit");
    setLoadingState(submitButton, true);

    const formData = new FormData(registerForm);

    if (selectedRole === "SELLER" && quillEditor) {
      const description = quillEditor.root.innerHTML;
      formData.set("store_description", description);
    }

    if (selectedRole === "SELLER" && croppedImageFile) {
      formData.set("store_logo", croppedImageFile, "store-logo.jpg");
    }

    ajax("/register", {
      method: "POST",
      body: formData,
      onSuccess: function (data) {
        if (data.success) {
          showToast("Registration successful!", "success");
          setTimeout(() => {
            window.location.href = data.redirect;
          }, 500);
        } else {
          if (data.message) {
            showToast(data.message, "error");
          }
          setLoadingState(submitButton, false);
        }
      },
      onError: function (error) {
        setLoadingState(submitButton, false);
      },
    });
  }

  function updatePasswordStrength(password) {
    const strengthBar = registerForm.querySelector(".strength-bar");
    const strengthText = registerForm.querySelector(".strength-text");

    if (!strengthBar || !strengthText) return;

    if (!password) {
      strengthBar.className = "strength-bar";
      strengthText.textContent = "";
      return;
    }

    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;

    strengthBar.className = "strength-bar";
    strengthText.className = "strength-text";

    if (strength < 3) {
      strengthBar.classList.add("weak");
      strengthText.classList.add("weak");
      strengthText.textContent = "Weak password";
    } else if (strength < 5) {
      strengthBar.classList.add("medium");
      strengthText.classList.add("medium");
      strengthText.textContent = "Medium password";
    } else {
      strengthBar.classList.add("strong");
      strengthText.classList.add("strong");
      strengthText.textContent = "Strong password";
    }
  }

  function showCroppedPreview(dataUrl) {
    const logoPreviewImg = document.getElementById("logoPreviewImg");

    if (logoPreviewImg) {
      logoPreviewImg.src = dataUrl;
    }
  }

  function resetLogoToPlaceholder() {
    const logoPreviewImg = document.getElementById("logoPreviewImg");

    if (logoPreviewImg) {
      logoPreviewImg.src = "/assets/profile-placeholder.png";
    }
  }

  function clearFormData() {
    const fullNameField = registerForm.querySelector('[name="full_name"]');
    const emailField = registerForm.querySelector('[name="email"]');
    const passwordField = registerForm.querySelector('[name="password"]');
    const confirmPasswordField = registerForm.querySelector('[name="password_confirmation"]');
    const addressField = registerForm.querySelector('[name="address"]');

    if (fullNameField) fullNameField.value = "";
    if (emailField) emailField.value = "";
    if (passwordField) passwordField.value = "";
    if (confirmPasswordField) confirmPasswordField.value = "";
    if (addressField) addressField.value = "";

    const strengthBar = registerForm.querySelector(".strength-bar");
    const strengthText = registerForm.querySelector(".strength-text");
    if (strengthBar) strengthBar.className = "strength-bar";
    if (strengthText) strengthText.textContent = "";

    const storeNameField = registerForm.querySelector('[name="store_name"]');
    const storeDescriptionField = registerForm.querySelector('[name="store_description"]');
    const logoField = registerForm.querySelector('[name="store_logo"]');
    const charCounter = registerForm.querySelector(".char-counter");

    if (storeNameField) storeNameField.value = "";
    if (storeDescriptionField) storeDescriptionField.value = "";
    if (logoField) logoField.value = "";
    if (charCounter) charCounter.textContent = "0/100";

    croppedImageFile = null;
    resetLogoToPlaceholder();

    if (quillEditor) {
      quillEditor.setText("");
    }

    clearErrors(registerForm);
  }
});
