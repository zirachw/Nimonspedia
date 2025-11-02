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

  // Add aria-labels to toolbar buttons for accessibility
  const toolbar = quill.getModule('toolbar');
  if (toolbar && toolbar.container) {
    const buttons = {
      '.ql-bold': 'Bold',
      '.ql-italic': 'Italic',
      '.ql-underline': 'Underline',
      '.ql-list[value="ordered"]': 'Ordered list',
      '.ql-list[value="bullet"]': 'Bullet list',
      '.ql-link': 'Insert link',
      '.ql-clean': 'Clear formatting'
    };

    Object.entries(buttons).forEach(([selector, label]) => {
      const button = toolbar.container.querySelector(selector);
      if (button) {
        button.setAttribute('aria-label', label);
      }
    });
  }

  return quill;
}
