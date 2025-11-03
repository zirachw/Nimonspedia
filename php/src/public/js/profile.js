const validator = new Validator();

let logoCropper = null;
let croppedLogoFile = null;
let storeQuillEditor = null;

document.addEventListener("DOMContentLoaded", function () {
  const isSeller = document.getElementById("store") !== null;

  initializeProfile();
  setupTabs(isSeller);

  if (isSeller) {
    setupSellerFeatures();
  }

  displaySessionMessages();
});

function initializeProfile() {
  setupPasswordToggles();
  setupPasswordValidation();
  setupProfileForm();
  setupPasswordForm();
  setupModals();
}

function displaySessionMessages() {
  const mainContent = document.querySelector(".main-content");

  if (mainContent) {
    const successMessage = mainContent.getAttribute("data-success-message");
    const errorMessage = mainContent.getAttribute("data-error-message");

    if (successMessage && typeof showToast === "function") {
      showToast(successMessage, "success");
    }

    if (errorMessage && typeof showToast === "function") {
      showToast(errorMessage, "error");
    }
  }
}

function setupTabs(isSeller) {
  const tabLinks = document.querySelectorAll(".tab-link");
  const tabContentPanels = document.querySelectorAll(".tab-content-panel");

  function switchToTab(targetTab) {
    tabLinks.forEach((item) => item.classList.remove("active"));
    tabContentPanels.forEach((panel) => panel.classList.remove("active"));

    const targetLink = document.querySelector(`[data-tab="${targetTab}"]`);
    const targetPanel = document.getElementById(targetTab);

    if (targetLink && targetPanel) {
      targetLink.classList.add("active");
      targetPanel.classList.add("active");

      window.history.replaceState(null, null, `#${targetTab}`);
    }

    if (targetTab === "store" && isSeller) {
      const editorElement = document.getElementById("store-description-editor");

      if (editorElement && typeof initRichTextEditor === "function") {
        if (!storeQuillEditor && !editorElement.classList.contains("ql-container")) {
          storeQuillEditor = initRichTextEditor("store-description-editor", {
            placeholder: "Enter your store description...",
          });

          const storeDescriptionTextarea = document.getElementById("store-description-textarea");
          const initialContent = storeDescriptionTextarea.value;
          if (initialContent) {
            storeQuillEditor.root.innerHTML = initialContent;
          }

          storeQuillEditor.on("text-change", function () {
            storeDescriptionTextarea.value = storeQuillEditor.root.innerHTML;
          });
        } else if (!storeQuillEditor && editorElement.querySelector(".ql-editor")) {
          storeQuillEditor = editorElement.__quill;
        }
      }
    }
  }

  tabLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const targetTab = link.getAttribute("data-tab");
      switchToTab(targetTab);
    });
  });

  const hash = window.location.hash.substring(1);
  if (hash && document.getElementById(hash)) {
    switchToTab(hash);
  }

  window.addEventListener('hashchange', function() {
    const newHash = window.location.hash.substring(1);
    if (newHash && document.getElementById(newHash)) {
      switchToTab(newHash);
    }
  });
}

function setupPasswordToggles() {
  const toggleButtons = document.querySelectorAll(".password-toggle");
  toggleButtons.forEach((btn) => {
    btn.addEventListener("click", function () {
      const targetId = this.getAttribute("data-target");
      const input = document.getElementById(targetId);

      if (input.type === "password") {
        input.type = "text";
        this.querySelector(".toggle-icon").textContent = "👁️";
      } else {
        input.type = "password";
        this.querySelector(".toggle-icon").textContent = "👁️‍🗨️";
      }
    });
  });
}

function setupPasswordValidation() {
  const newPasswordInput = document.getElementById("new-password");
  const confirmPasswordInput = document.getElementById("confirm-password");

  if (newPasswordInput) {
    newPasswordInput.addEventListener("input", function () {
      validatePasswordStrength(this.value);
      if (confirmPasswordInput) {
        checkPasswordMatch();
      }
    });
  }
  if (confirmPasswordInput) {
    confirmPasswordInput.addEventListener("input", function () {
      checkPasswordMatch();
    });
  }
}

function validatePasswordStrength(password) {
  const requirements = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };

  Object.keys(requirements).forEach((key) => {
    const item = document.querySelector(`.requirement-item[data-requirement="${key}"]`);
    if (item) {
      if (requirements[key]) {
        item.classList.add("met");
      } else {
        item.classList.remove("met");
      }
    }
  });

  return Object.values(requirements).every((v) => v);
}

function checkPasswordMatch() {
  const newPassword = document.getElementById("new-password").value;
  const confirmPassword = document.getElementById("confirm-password").value;
  const matchMessage = document.getElementById("password-match-message");

  if (!matchMessage) return;

  if (confirmPassword.length === 0) {
    matchMessage.textContent = "";
    matchMessage.className = "form-help";
    return;
  }
  if (newPassword === confirmPassword) {
    matchMessage.textContent = "✓ Passwords match";
    matchMessage.className = "form-help match";
    return true;
  } else {
    matchMessage.textContent = "✗ Passwords do not match";
    matchMessage.className = "form-help no-match";
    return false;
  }
}

function setupProfileForm() {
  const form = document.getElementById("profile-form");

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      openProfileConfirmModal();
    });
  }
}

function setupPasswordForm() {
  const form = document.getElementById("password-form");

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      if (!checkPasswordMatch()) {
        showToast("Passwords do not match", "error");
        return;
      }

      const newPassword = document.getElementById("new-password").value;
      if (!validatePasswordStrength(newPassword)) {
        showToast("Password does not meet requirements", "error");
        return;
      }

      openPasswordConfirmModal();
    });
  }
}

function submitProfileUpdate() {
  const form = document.getElementById("profile-form");
  closeProfileConfirmModal();
  form.submit();
}

function submitPasswordUpdate() {
  const form = document.getElementById("password-form");
  const isSeller = document.getElementById("store-panel") !== null;

  if (isSeller) {
    const personalForm = document.getElementById("profile-form");
    if (personalForm) {
      const fullNameInput = document.createElement("input");
      fullNameInput.type = "hidden";
      fullNameInput.name = "full_name";
      fullNameInput.value = personalForm.querySelector('[name="full_name"]').value;
      form.appendChild(fullNameInput);

      const addressInput = document.createElement("input");
      addressInput.type = "hidden";
      addressInput.name = "address";
      addressInput.value = personalForm.querySelector('[name="address"]').value;
      form.appendChild(addressInput);
    }
  }

  closePasswordConfirmModal();
  form.submit();
}

function submitStoreUpdate() {
  const form = document.getElementById("store-form");

  if (croppedLogoFile) {
    const logoInput = document.getElementById("store-logo");
    const dt = new DataTransfer();
    dt.items.add(croppedLogoFile);
    logoInput.files = dt.files;
  }

  closeStoreConfirmModal();
  form.submit();
}

function openProfileConfirmModal() {
  const modal = document.getElementById("profile-confirm-modal");
  if (modal) {
    modal.classList.add("show");
  }
}

function closeProfileConfirmModal() {
  const modal = document.getElementById("profile-confirm-modal");
  if (modal) {
    modal.classList.remove("show");
  }
}

function openPasswordConfirmModal() {
  const modal = document.getElementById("password-confirm-modal");
  if (modal) {
    modal.classList.add("show");
  }
}

function closePasswordConfirmModal() {
  const modal = document.getElementById("password-confirm-modal");
  if (modal) {
    modal.classList.remove("show");
  }
}

function openStoreConfirmModal() {
  const modal = document.getElementById("store-confirm-modal");
  if (modal) {
    modal.classList.add("show");
  }
}

function closeStoreConfirmModal() {
  const modal = document.getElementById("store-confirm-modal");
  if (modal) {
    modal.classList.remove("show");
  }
}

function setupModals() {
  const profileModal = document.getElementById("profile-confirm-modal");
  const closeProfileBtn = document.getElementById("close-profile-modal");
  const cancelProfileBtn = document.getElementById("cancel-profile-update");
  const confirmProfileBtn = document.getElementById("confirm-profile-update");

  if (closeProfileBtn) {
    closeProfileBtn.addEventListener("click", closeProfileConfirmModal);
  }
  if (cancelProfileBtn) {
    cancelProfileBtn.addEventListener("click", closeProfileConfirmModal);
  }
  if (confirmProfileBtn) {
    confirmProfileBtn.addEventListener("click", submitProfileUpdate);
  }
  if (profileModal) {
    profileModal.addEventListener("click", function (e) {
      if (e.target === profileModal) {
        closeProfileConfirmModal();
      }
    });
  }

  const passwordModal = document.getElementById("password-confirm-modal");
  const closePasswordBtn = document.getElementById("close-password-modal");
  const cancelPasswordBtn = document.getElementById("cancel-password-update");
  const confirmPasswordBtn = document.getElementById("confirm-password-update");

  if (closePasswordBtn) {
    closePasswordBtn.addEventListener("click", closePasswordConfirmModal);
  }
  if (cancelPasswordBtn) {
    cancelPasswordBtn.addEventListener("click", closePasswordConfirmModal);
  }
  if (confirmPasswordBtn) {
    confirmPasswordBtn.addEventListener("click", submitPasswordUpdate);
  }
  if (passwordModal) {
    passwordModal.addEventListener("click", function (e) {
      if (e.target === passwordModal) {
        closePasswordConfirmModal();
      }
    });
  }

  const storeModal = document.getElementById("store-confirm-modal");
  const closeStoreBtn = document.getElementById("close-store-modal");
  const cancelStoreBtn = document.getElementById("cancel-store-update");
  const confirmStoreBtn = document.getElementById("confirm-store-update");

  if (closeStoreBtn) {
    closeStoreBtn.addEventListener("click", closeStoreConfirmModal);
  }
  if (cancelStoreBtn) {
    cancelStoreBtn.addEventListener("click", closeStoreConfirmModal);
  }
  if (confirmStoreBtn) {
    confirmStoreBtn.addEventListener("click", submitStoreUpdate);
  }
  if (storeModal) {
    storeModal.addEventListener("click", function (e) {
      if (e.target === storeModal) {
        closeStoreConfirmModal();
      }
    });
  }
}

function setupSellerFeatures() {
  initializeImageCropper();
  setupLogoUpload();
  setupStoreForm();
}

function initializeImageCropper() {
  logoCropper = new ImageCropper({
    targetWidth: 400,
    targetHeight: 400,
    aspectRatio: 1,
    onSave: (file, dataUrl) => {
      croppedLogoFile = file;
      document.getElementById("croppedLogoData").value = dataUrl;

      const logoPreviewImg = document.getElementById("logoPreviewImg");
      if (logoPreviewImg) {
        logoPreviewImg.src = dataUrl;
      }

      const editBtn = document.getElementById("btnEditLogo");
      if (editBtn) {
        editBtn.textContent = "Change Logo";
      }

      document.getElementById("removeLogo").value = "0";
      showToast('Logo cropped successfully. Click "Update Store" to save.', "success");
    },
    onCancel: () => {
      const logoPreviewImg = document.getElementById("logoPreviewImg");
      if (logoPreviewImg) {
        logoPreviewImg.src = "/assets/logo-placeholder.png";
      }
      document.getElementById("croppedLogoData").value = "";
      document.getElementById("removeLogo").value = "1";
      croppedLogoFile = null;

      const editBtn = document.getElementById("btnEditLogo");
      if (editBtn) {
        editBtn.textContent = "Edit Logo";
      }

      showToast('Logo will be removed. Click "Update Store" to save changes.', "info");
    },
    onClose: () => {
    },
  });
}

function setupLogoUpload() {

  const editLogoBtn = document.getElementById("btnEditLogo");
  if (editLogoBtn) {
    editLogoBtn.addEventListener("click", function () {
      document.getElementById("store-logo").click();
    });
  }

  const storeLogoInput = document.getElementById("store-logo");
  if (storeLogoInput) {
    storeLogoInput.addEventListener("change", function (e) {
      const file = e.target.files[0];
      if (file && logoCropper) {
        logoCropper.open(file);
      }
      e.target.value = "";
    });
  }
}

function setupStoreForm() {
  const storeForm = document.getElementById("store-form");
  if (storeForm) {
    storeForm.addEventListener("submit", function (e) {
      e.preventDefault();
      openStoreConfirmModal();
    });
  }
}
