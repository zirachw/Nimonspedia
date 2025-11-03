function ajax(url, options = {}) {
  const xhr = new XMLHttpRequest();
  const method = options.method || "GET";
  const body = options.body || null;
  const onSuccess = options.onSuccess || function () {};
  const onError = options.onError || function () {};

  xhr.onreadystatechange = function () {
    if (this.readyState === 4) {
      if (this.status >= 200 && this.status < 300) {
        const data = JSON.parse(this.responseText);
        onSuccess(data);
      } else {
        try {
          const errorData = JSON.parse(this.responseText);
          if (!errorData.invalidProducts && typeof showToast === "function") {
            showToast(errorData.error || errorData.message || "An error occurred", "error");
          }
          onError(errorData.error || errorData.message || "An error occurred", errorData);
        } catch (e) {
          if (typeof showToast === "function") {
            showToast("Internal server error occurred. Please try again.", "error");
          }
          onError("Server error", { message: "Server error" });
        }
      }
    }
  };

  xhr.open(method, url, true);
  xhr.setRequestHeader("X-Requested-With", "XMLHttpRequest");

  if (options.headers) {
    Object.keys(options.headers).forEach((key) => {
      xhr.setRequestHeader(key, options.headers[key]);
    });
  }

  xhr.send(body);
}
