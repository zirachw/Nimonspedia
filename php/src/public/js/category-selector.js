class CategorySelector {
    constructor(containerSelector, options = {}) {
        this.container = document.querySelector(containerSelector);
        if (!this.container) return console.error('Category selector container not found:', containerSelector);

        this.options = {
            placeholder: 'Type to search categories...',
            maxSelections: null,
            apiEndpoint: '/seller/api/categories',
            initialCategories: [],
            ...options
        };

        this.selectedCategories = [];
        this.availableCategories = [];
        this.isLoading = false;
        this.currentFocus = -1;

        this.init();
    }

    init() {
        this.render();
        this.attachEventListeners();
        this.loadCategories();
    }

    render() {
        this.container.innerHTML = `
            <div class="category-selector-wrapper">
                <div class="category-tags" id="categoryTags">
                    <div class="category-input-wrapper">
                        <input type="text" class="category-input" id="categoryInput"
                            placeholder="${this.options.placeholder}" autocomplete="off">
                    </div>
                </div>
                <div class="category-suggestions" id="categorySuggestions"></div>
            </div>`;

        this.tagsContainer = this.container.querySelector('#categoryTags');
        this.input = this.container.querySelector('#categoryInput');
        this.suggestionsContainer = this.container.querySelector('#categorySuggestions');
        this.inputWrapper = this.container.querySelector('.category-input-wrapper');
    }

    attachEventListeners() {
        this.input.addEventListener('input', (e) => this.filterAndShowSuggestions(e.target.value.trim()));
        this.input.addEventListener('keydown', (e) => this.handleKeyDown(e));
        this.input.addEventListener('focus', () => this.showSuggestions());
        document.addEventListener('click', (e) => !this.container.contains(e.target) && this.hideSuggestions());
        this.tagsContainer.addEventListener('click', (e) => e.target === this.tagsContainer && this.input.focus());
    }

    loadCategories() {
        this.isLoading = true;
        const self = this;
        ajax(this.options.apiEndpoint, {
            method: 'GET',
            onSuccess: function(data) {
                self.availableCategories = data.success && data.categories ? data.categories : [];
                self.isLoading = false;
                if (self.options.initialCategories && self.options.initialCategories.length > 0) {
                    self.options.initialCategories.forEach(cat => self.addCategory(cat));
                }
            },
            onError: function(error) {
                console.error('Failed to load categories:', error);
                self.availableCategories = [];
                self.isLoading = false;
            }
        });
    }

    handleKeyDown(e) {
        const suggestions = this.suggestionsContainer.querySelectorAll('.category-suggestion-item');

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            this.currentFocus = (this.currentFocus + 1) % suggestions.length;
            this.setActiveItem(suggestions);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            this.currentFocus = this.currentFocus <= 0 ? suggestions.length - 1 : this.currentFocus - 1;
            this.setActiveItem(suggestions);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (this.currentFocus > -1 && suggestions[this.currentFocus]) {
                suggestions[this.currentFocus].click();
            }
        } else if (e.key === 'Escape') {
            this.hideSuggestions();
        } else if (e.key === 'Backspace' && !this.input.value && this.selectedCategories.length) {
            this.removeCategory(this.selectedCategories[this.selectedCategories.length - 1].id);
        }
    }

    setActiveItem(suggestions) {
        suggestions.forEach((item, i) => {
            item.classList.toggle('highlight', i === this.currentFocus);
            if (i === this.currentFocus) item.scrollIntoView({ block: 'nearest' });
        });
    }

    filterAndShowSuggestions(query) {
        this.currentFocus = -1;
        const filtered = query
            ? this.availableCategories.filter(cat =>
                !this.selectedCategories.find(s => s.id === cat.id) &&
                cat.name.toLowerCase().includes(query.toLowerCase()))
            : this.availableCategories.filter(cat => !this.selectedCategories.find(s => s.id === cat.id));
        this.renderSuggestions(filtered, query);
    }

    renderSuggestions(categories, query) {
        if (this.isLoading) {
            this.suggestionsContainer.innerHTML = '<div class="category-loading">Loading categories</div>';
            this.suggestionsContainer.classList.add('show');
            return;
        }

        if (!categories.length && !query) {
            this.suggestionsContainer.innerHTML = '<div class="category-no-results">All categories selected</div>';
            this.suggestionsContainer.classList.add('show');
            return;
        }

        let html = categories.map(cat => `
            <div class="category-suggestion-item" data-id="${cat.id}" data-name="${this.escapeHtml(cat.name)}">
                ${this.highlightMatch(cat.name, query)}
            </div>`).join('');

        this.suggestionsContainer.innerHTML = html || (query ? '<div class="category-no-results">No matching categories</div>' : '');
        this.attachSuggestionListeners();
        this.suggestionsContainer.classList.add('show');
    }

    highlightMatch(text, query) {
        if (!query) return this.escapeHtml(text);
        const regex = new RegExp(`(${this.escapeRegex(query)})`, 'gi');
        return this.escapeHtml(text).replace(regex, '<strong>$1</strong>');
    }

    attachSuggestionListeners() {
        this.suggestionsContainer.querySelectorAll('.category-suggestion-item').forEach(item => {
            item.addEventListener('click', () => {
                const category = this.availableCategories.find(c => c.id === parseInt(item.dataset.id));
                category && this.addCategory(category);
            });
        });
    }

    addCategory(category) {
        if (this.selectedCategories.find(c => c.id === category.id)) {
            this.input.value = '';
            this.hideSuggestions();
            return;
        }

        if (this.options.maxSelections && this.selectedCategories.length >= this.options.maxSelections) {
            typeof showToast === 'function' && showToast(`Maximum ${this.options.maxSelections} categories allowed`, 'warning');
            return;
        }

        this.selectedCategories.push(category);
        this.renderTags();
        this.input.value = '';
        this.updateHiddenInputs();
        this.hideSuggestions();
        this.input.focus();
        this.container.dispatchEvent(new CustomEvent('categoryAdded', { detail: { category } }));
    }

    removeCategory(categoryId) {
        this.selectedCategories = this.selectedCategories.filter(c => c.id !== categoryId);
        this.renderTags();
        this.updateHiddenInputs();
        this.input.focus();
        this.container.dispatchEvent(new CustomEvent('categoryRemoved', { detail: { categoryId } }));
    }

    renderTags() {
        const tags = this.tagsContainer.querySelectorAll('.category-tag');
        tags.forEach(tag => tag.remove());

        this.selectedCategories.forEach(category => {
            const tag = document.createElement('div');
            tag.className = 'category-tag';
            tag.innerHTML = `
                <span>${this.escapeHtml(category.name)}</span>
                <button type="button" class="category-tag-remove" data-id="${category.id}">×</button>
            `;

            const removeBtn = tag.querySelector('.category-tag-remove');
            removeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.removeCategory(category.id);
            });

            this.tagsContainer.insertBefore(tag, this.inputWrapper);
        });
    }

    updateHiddenInputs() {
        const existingInputs = this.container.querySelectorAll('.category-hidden-input');
        existingInputs.forEach(input => input.remove());

        this.selectedCategories.forEach((category, index) => {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = 'category_ids[]';
            input.value = category.id;
            input.className = 'category-hidden-input';
            this.container.appendChild(input);
        });
    }

    showSuggestions() {
        if (this.input.value.trim()) {
            this.filterAndShowSuggestions(this.input.value.trim());
        } else {
            this.showAllSuggestions();
        }
    }

    showAllSuggestions() {
        const unselected = this.availableCategories.filter(cat =>
            !this.selectedCategories.find(s => s.id === cat.id)
        );
        this.renderSuggestions(unselected, '');
    }

    hideSuggestions() {
        this.suggestionsContainer.classList.remove('show');
        this.currentFocus = -1;
    }

    getSelectedCategories() {
        return [...this.selectedCategories];
    }

    setCategories(categories) {
        this.selectedCategories = [];
        categories.forEach(cat => this.addCategory(cat));
    }

    clear() {
        this.selectedCategories = [];
        this.renderTags();
        this.updateHiddenInputs();
    }

    escapeRegex(text) {
        return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
}
