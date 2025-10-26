function initRichTextEditor(elementId, options = {}) {
  const defaultOptions = {
    theme: "snow",
    modules: {
      toolbar: [
        ["bold", "italic", "underline"],
        [{ list: "ordered" }, { list: "bullet" }],
        ["link"],
        ["clean"],
      ],
    },
    placeholder: options.placeholder || "Write something...",
  };

  const config = { ...defaultOptions, ...options };
  const quill = new Quill("#" + elementId, config);

  return quill;
}
