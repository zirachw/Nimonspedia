class Validator {
  constructor() {
    this.errors = {};
  }

  validate(data, rules) {
    this.errors = {};

    for (const field in rules) {
      const ruleString = rules[field];
      const ruleList = ruleString.split("|");
      const value = data[field] !== undefined ? data[field] : null;

      for (const rule of ruleList) {
        this.applyRule(field, value, rule, data);
      }
    }

    if (Object.keys(this.errors).length > 0) {
      return { valid: false, errors: this.errors };
    }

    return { valid: true, data: data };
  }

  applyRule(field, value, rule, allData) {
    const [ruleName, param] = rule.split(":");

    switch (ruleName) {
      case "required":
        if (!value && value !== "0") {
          this.addError(field, this.capitalize(field) + " is required");
        }
        break;

      case "email":
        if (value && !this.isValidEmail(value)) {
          this.addError(field, this.capitalize(field) + " must be a valid email");
        }
        break;

      case "min":
        if (value && value.length < parseInt(param)) {
          this.addError(field, this.capitalize(field) + ` must be at least ${param} characters`);
        }
        break;

      case "max":
        if (value && value.length > parseInt(param)) {
          this.addError(field, this.capitalize(field) + ` must not exceed ${param} characters`);
        }
        break;

      case "numeric":
        if (value && !this.isNumeric(value)) {
          this.addError(field, this.capitalize(field) + " must be a number");
        }
        break;

      case "minValue":
        if (value !== null && value !== undefined && parseFloat(value) < parseFloat(param)) {
          this.addError(field, this.capitalize(field) + ` must be at least ${param}`);
        }
        break;

      case "maxValue":
        if (value !== null && value !== undefined && parseFloat(value) > parseFloat(param)) {
          this.addError(field, this.capitalize(field) + ` must not exceed ${param}`);
        }
        break;

      case "alpha":
        if (value && !/^[a-zA-Z]+$/.test(value)) {
          this.addError(field, this.capitalize(field) + " must contain only letters");
        }
        break;

      case "alphanumeric":
        if (value && !/^[a-zA-Z0-9]+$/.test(value)) {
          this.addError(field, this.capitalize(field) + " must contain only letters and numbers");
        }
        break;

      case "confirmed":
        const confirmField = field + "_confirmation";
        const confirmValue = allData[confirmField];
        if (value && confirmValue && value !== confirmValue) {
          this.addError(field, this.capitalize(field) + " confirmation does not match");
        }
        break;

      case "strongPassword":
        if (value) {
          if (value.length < 8) {
            this.addError(field, "Password must be at least 8 characters");
            break;
          }
          if (!/[A-Z]/.test(value)) {
            this.addError(field, "Password must contain at least one uppercase letter");
            break;
          }
          if (!/[a-z]/.test(value)) {
            this.addError(field, "Password must contain at least one lowercase letter");
            break;
          }
          if (!/[0-9]/.test(value)) {
            this.addError(field, "Password must contain at least one number");
            break;
          }
          if (!/[^A-Za-z0-9]/.test(value)) {
            this.addError(field, "Password must contain at least one special character");
            break;
          }
        }
        break;

      case "fileType":
        if (value && value instanceof File) {
          const allowedTypes = param.split(",");
          const fileExtension = value.name.split(".").pop().toLowerCase();
          if (!allowedTypes.includes(fileExtension)) {
            this.addError(field, `File must be one of: ${allowedTypes.join(", ")}`);
          }
        }
        break;

      case "fileSize":
        if (value && value instanceof File) {
          const maxSizeMB = parseFloat(param);
          const fileSizeMB = value.size / (1024 * 1024);
          if (fileSizeMB > maxSizeMB) {
            this.addError(field, `File size must not exceed ${maxSizeMB}MB`);
          }
        }
        break;
    }
  }

  addError(field, message) {
    if (!this.errors[field]) {
      this.errors[field] = [];
    }
    this.errors[field].push(message);
  }

  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  isNumeric(value) {
    return !isNaN(parseFloat(value)) && isFinite(value);
  }

  capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1).replace(/_/g, " ");
  }

  getErrors() {
    return this.errors;
  }
}
