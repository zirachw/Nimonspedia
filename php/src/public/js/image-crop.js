class ImageCropper {
  constructor(options = {}) {
    this.targetWidth = options.targetWidth || 400;
    this.targetHeight = options.targetHeight || 400;
    this.aspectRatio = options.aspectRatio || 1; 
    this.onSave = options.onSave || null;
    this.onCancel = options.onCancel || null;
    this.onClose = options.onClose || null;

    this.modal = null;
    this.image = null;
    this.overlay = null;
    this.imageData = null;
    this.imageNaturalWidth = 0;
    this.imageNaturalHeight = 0;

    this.cropData = {
      x: 0,
      y: 0,
      width: 200,
      height: 200,
    };
    this.isDragging = false;
    this.isResizing = false;
    this.resizeHandle = null;
    this.startPos = { x: 0, y: 0 };

    this.init();
  }

  init() {
    this.createModal();
    this.attachEventListeners();
  }

  createModal() {
    const modalHTML = `
      <div class="crop-modal" id="cropModal">
        <div class="crop-modal-content">
          <div class="crop-modal-header">
            <h3>Edit Profile Image</h3>
            <button type="button" class="crop-modal-close" id="cropModalClose">×</button>
          </div>
          
          <div class="crop-container" id="cropContainer">
            <img src="" alt="Crop preview" class="crop-image" id="cropImage">
            <div class="crop-overlay" id="cropOverlay">
              <div class="crop-handle nw" data-handle="nw"></div>
              <div class="crop-handle ne" data-handle="ne"></div>
              <div class="crop-handle sw" data-handle="sw"></div>
              <div class="crop-handle se" data-handle="se"></div>
            </div>
          </div>
          
          <div class="crop-preview-section">
            <span class="crop-preview-label">Preview</span>
            <div class="crop-preview-container">
              <div class="crop-preview">
                <img src="" alt="Preview" id="cropPreviewImage">
              </div>
            </div>
          </div>
          
          <div class="crop-modal-actions">
            <button type="button" class="btn btn-danger" id="btnCropCancel">Remove Image</button>
            <button type="button" class="btn btn-primary" id="btnCropSave">Save</button>
          </div>
        </div>
      </div>
    `;

    const existingModal = document.getElementById("cropModal");
    if (existingModal) {
      existingModal.remove();
    }

    document.body.insertAdjacentHTML("beforeend", modalHTML);

    this.modal = document.getElementById("cropModal");
    this.image = document.getElementById("cropImage");
    this.overlay = document.getElementById("cropOverlay");
    this.previewImage = document.getElementById("cropPreviewImage");
    this.container = document.getElementById("cropContainer");
  }

  attachEventListeners() {
    // Close modal (X button) - just close
    document.getElementById("cropModalClose").addEventListener("click", () => {
      if (this.onClose) {
        this.onClose();
      }
      this.close();
    });

    // Cancel button (Remove Image) - remove the image
    document.getElementById("btnCropCancel").addEventListener("click", () => {
      if (this.onCancel) {
        this.onCancel();
      }
      this.close();
    });

    document.getElementById("btnCropSave").addEventListener("click", () => {
      this.saveCroppedImage();
    });

    this.overlay.addEventListener("mousedown", (e) => {
      if (e.target.classList.contains("crop-handle")) {
        this.startResize(e);
      } else {
        this.startDrag(e);
      }
      e.preventDefault();
    });

    document.addEventListener("mousemove", (e) => {
      if (this.isDragging) {
        this.drag(e);
      } else if (this.isResizing) {
        this.resize(e);
      }
    });

    document.addEventListener("mouseup", () => {
      this.isDragging = false;
      this.isResizing = false;
      this.resizeHandle = null;
    });

    // Image load
    this.image.addEventListener("load", () => {
      this.imageNaturalWidth = this.image.naturalWidth;
      this.imageNaturalHeight = this.image.naturalHeight;
      this.initCropArea();
    });
  }

  open(file) {
    if (!file || !file.type.startsWith("image/")) {
      alert("Please select a valid image file");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      this.imageData = e.target.result;
      this.image.src = e.target.result;
      this.modal.classList.add("active");
    };
    reader.readAsDataURL(file);
  }

  close() {
    this.modal.classList.remove("active");
    this.image.src = "";
    this.previewImage.src = "";
  }

  initCropArea() {
    const imageRect = this.image.getBoundingClientRect();
    const containerRect = this.container.getBoundingClientRect();

    const minDimension = Math.min(imageRect.width, imageRect.height);
    const cropSize = Math.min(minDimension * 0.7, 300);

    const imageOffsetX = imageRect.left - containerRect.left;
    const imageOffsetY = imageRect.top - containerRect.top;

    this.cropData = {
      x: imageOffsetX + (imageRect.width - cropSize) / 2,
      y: imageOffsetY + (imageRect.height - cropSize) / 2,
      width: cropSize,
      height: cropSize / this.aspectRatio,
    };

    this.updateOverlay();
    this.updatePreview();
  }

  updateOverlay() {
    this.overlay.style.left = this.cropData.x + "px";
    this.overlay.style.top = this.cropData.y + "px";
    this.overlay.style.width = this.cropData.width + "px";
    this.overlay.style.height = this.cropData.height + "px";
  }

  startDrag(e) {
    this.isDragging = true;
    const overlayRect = this.overlay.getBoundingClientRect();
    this.startPos = {
      x: e.clientX - overlayRect.left,
      y: e.clientY - overlayRect.top,
    };
  }

  drag(e) {
    if (!this.isDragging) return;

    const containerRect = this.container.getBoundingClientRect();
    const imageRect = this.image.getBoundingClientRect();

    let newX = e.clientX - containerRect.left - this.startPos.x;
    let newY = e.clientY - containerRect.top - this.startPos.y;

    const imageLeft = imageRect.left - containerRect.left;
    const imageTop = imageRect.top - containerRect.top;
    const imageRight = imageLeft + imageRect.width;
    const imageBottom = imageTop + imageRect.height;

    newX = Math.max(imageLeft, Math.min(newX, imageRight - this.cropData.width));
    newY = Math.max(imageTop, Math.min(newY, imageBottom - this.cropData.height));

    this.cropData.x = newX;
    this.cropData.y = newY;

    this.updateOverlay();
    this.updatePreview();
  }

  startResize(e) {
    this.isResizing = true;
    this.resizeHandle = e.target.dataset.handle;
    this.startPos = {
      x: e.clientX,
      y: e.clientY,
      cropX: this.cropData.x,
      cropY: this.cropData.y,
      cropWidth: this.cropData.width,
      cropHeight: this.cropData.height,
    };
  }

  resize(e) {
    if (!this.isResizing) return;

    const dx = e.clientX - this.startPos.x;
    const dy = e.clientY - this.startPos.y;

    const containerRect = this.container.getBoundingClientRect();
    const imageRect = this.image.getBoundingClientRect();
    const imageLeft = imageRect.left - containerRect.left;
    const imageTop = imageRect.top - containerRect.top;

    let newX = this.startPos.cropX;
    let newY = this.startPos.cropY;
    let newWidth = this.startPos.cropWidth;
    let newHeight = this.startPos.cropHeight;

    switch (this.resizeHandle) {
      case "se": // Bottom-right
        newWidth = this.startPos.cropWidth + dx;
        newHeight = newWidth / this.aspectRatio;
        break;
      case "sw": // Bottom-left
        newWidth = this.startPos.cropWidth - dx;
        newHeight = newWidth / this.aspectRatio;
        newX = this.startPos.cropX + dx;
        break;
      case "ne": // Top-right
        newWidth = this.startPos.cropWidth + dx;
        newHeight = newWidth / this.aspectRatio;
        newY = this.startPos.cropY + this.startPos.cropHeight - newHeight;
        break;
      case "nw": // Top-left
        newWidth = this.startPos.cropWidth - dx;
        newHeight = newWidth / this.aspectRatio;
        newX = this.startPos.cropX + dx;
        newY = this.startPos.cropY + this.startPos.cropHeight - newHeight;
        break;
    }

    if (newWidth < 50 || newHeight < 50) return;

    if (newX < imageLeft) {
      const diff = imageLeft - newX;
      newX = imageLeft;
      newWidth -= diff;
      newHeight = newWidth / this.aspectRatio;
    }
    if (newY < imageTop) {
      const diff = imageTop - newY;
      newY = imageTop;
      newHeight -= diff;
      newWidth = newHeight * this.aspectRatio;
    }
    if (newX + newWidth > imageLeft + imageRect.width) {
      newWidth = imageLeft + imageRect.width - newX;
      newHeight = newWidth / this.aspectRatio;
    }
    if (newY + newHeight > imageTop + imageRect.height) {
      newHeight = imageTop + imageRect.height - newY;
      newWidth = newHeight * this.aspectRatio;
    }

    this.cropData = { x: newX, y: newY, width: newWidth, height: newHeight };
    this.updateOverlay();
    this.updatePreview();
  }

  getCropCoordinates() {
    const containerRect = this.container.getBoundingClientRect();
    const imageRect = this.image.getBoundingClientRect();
    const imageOffsetX = imageRect.left - containerRect.left;
    const imageOffsetY = imageRect.top - containerRect.top;

    const displayX = this.cropData.x - imageOffsetX;
    const displayY = this.cropData.y - imageOffsetY;
    const displayWidth = this.cropData.width;
    const displayHeight = this.cropData.height;

    const scaleX = this.imageNaturalWidth / this.image.offsetWidth;
    const scaleY = this.imageNaturalHeight / this.image.offsetHeight;

    return {
      x: Math.round(displayX * scaleX),
      y: Math.round(displayY * scaleY),
      width: Math.round(displayWidth * scaleX),
      height: Math.round(displayHeight * scaleY),
    };
  }

  updatePreview() {
    const canvas = document.createElement("canvas");
    canvas.width = this.targetWidth;
    canvas.height = this.targetHeight;
    const ctx = canvas.getContext("2d");

    const img = new Image();
    img.onload = () => {
      const crop = this.getCropCoordinates();

      ctx.drawImage(
        img,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        this.targetWidth,
        this.targetHeight
      );

      this.previewImage.src = canvas.toDataURL("image/jpeg", 0.9);
    };
    img.src = this.imageData;
  }

  saveCroppedImage() {
    const canvas = document.createElement("canvas");
    canvas.width = this.targetWidth;
    canvas.height = this.targetHeight;
    const ctx = canvas.getContext("2d");

    const img = new Image();
    img.onload = () => {
      const crop = this.getCropCoordinates();

      ctx.drawImage(
        img,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        this.targetWidth,
        this.targetHeight
      );

      canvas.toBlob(
        (blob) => {
          const file = new File([blob], "cropped-image.jpg", {
            type: "image/jpeg",
            lastModified: Date.now(),
          });

          if (this.onSave) {
            this.onSave(file, canvas.toDataURL("image/jpeg", 0.9));
          }

          this.close();
        },
        "image/jpeg",
        0.9
      );
    };
    img.src = this.imageData;
  }
}
