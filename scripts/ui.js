// User Interface module
class UI {
    static init() {
        this.setupTheme();
        this.setupResponsive();
        this.setupGlobalListeners();
        this.updateUserInterface();
    }

    static setupTheme() {
        // Check saved theme
        const settings = Storage.getSettings();
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        
        let theme = settings.theme || 'auto';
        
        if (theme === 'auto') {
            theme = prefersDark ? 'dark' : 'light';
        }
        
        document.documentElement.setAttribute('data-theme', theme);
        
        // Update theme switcher if exists
        const themeSwitcher = document.getElementById('theme-switcher');
        if (themeSwitcher) {
            themeSwitcher.value = settings.theme || 'auto';
        }
    }

    static setupResponsive() {
        // Handle mobile menu
        const mobileMenuToggle = document.createElement('button');
        mobileMenuToggle.className = 'mobile-menu-toggle';
        mobileMenuToggle.innerHTML = '<i class="fas fa-bars"></i>';
        
        const nav = document.querySelector('.nav');
        if (nav && window.innerWidth < 768) {
            nav.insertAdjacentElement('beforebegin', mobileMenuToggle);
            
            mobileMenuToggle.addEventListener('click', () => {
                nav.classList.toggle('active');
                mobileMenuToggle.innerHTML = nav.classList.contains('active') ? 
                    '<i class="fas fa-times"></i>' : 
                    '<i class="fas fa-bars"></i>';
            });
            
            // Close menu when clicking outside
            document.addEventListener('click', (e) => {
                if (!e.target.closest('.nav') && !e.target.closest('.mobile-menu-toggle')) {
                    nav.classList.remove('active');
                    mobileMenuToggle.innerHTML = '<i class="fas fa-bars"></i>';
                }
            });
        }

        // Handle window resize
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                this.handleResize();
            }, 250);
        });
    }

    static handleResize() {
        const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
        const nav = document.querySelector('.nav');
        
        if (window.innerWidth >= 768) {
            if (nav) nav.classList.remove('active');
            if (mobileMenuToggle) mobileMenuToggle.style.display = 'none';
        } else {
            if (mobileMenuToggle) mobileMenuToggle.style.display = 'block';
        }
    }

    static setupGlobalListeners() {
        // Theme switcher
        const themeSwitcher = document.getElementById('theme-switcher');
        if (themeSwitcher) {
            themeSwitcher.addEventListener('change', (e) => {
                this.setTheme(e.target.value);
            });
        }

        // Language switcher
        const langSwitcher = document.getElementById('lang-switcher');
        if (langSwitcher) {
            langSwitcher.addEventListener('change', (e) => {
                this.setLanguage(e.target.value);
            });
        }

        // Close modals with ESC key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });

        // Update user activity
        document.addEventListener('mousemove', this.debounce(() => {
            Storage.setLastActivity();
        }, 1000));

        document.addEventListener('keydown', this.debounce(() => {
            Storage.setLastActivity();
        }, 1000));
    }

    static updateUserInterface() {
        const currentUser = Storage.getCurrentUser();
        
        if (currentUser) {
            // Update user name in header
            const userElements = document.querySelectorAll('#user-name, .user-name');
            userElements.forEach(el => {
                if (el) el.textContent = currentUser.name;
            });

            // Update user avatar
            const avatarElements = document.querySelectorAll('.avatar, .user-avatar');
            avatarElements.forEach(el => {
                if (el) {
                    const initials = this.getInitials(currentUser.name);
                    el.innerHTML = `<span>${initials}</span>`;
                }
            });

            // Update role-specific elements
            if (currentUser.role === 'admin') {
                document.querySelectorAll('.admin-only').forEach(el => {
                    el.style.display = 'block';
                });
            }

            // Update notification badge
            this.updateNotificationBadge();
        }

        // Update page title based on current page
        this.updatePageTitle();
    }

    static getInitials(name) {
        return name
            .split(' ')
            .map(word => word[0])
            .join('')
            .toUpperCase()
            .substring(0, 2);
    }

    static updateNotificationBadge() {
        const notifications = Storage.getNotifications();
        const currentUser = Storage.getCurrentUser();
        
        if (!currentUser) return;

        const unreadCount = notifications.filter(n => 
            n.userId === currentUser.id && !n.read
        ).length;

        const badgeElements = document.querySelectorAll('.notification-badge, .badge');
        badgeElements.forEach(badge => {
            if (badge.closest('#notifications-btn')) {
                badge.textContent = unreadCount > 0 ? unreadCount : '';
                badge.style.display = unreadCount > 0 ? 'flex' : 'none';
            }
        });
    }

    static updatePageTitle() {
        const currentPage = window.location.pathname.split('/').pop();
        const pageTitles = {
            'index.html': 'Tableau de Bord',
            'profile.html': 'Mon Profil',
            'admin.html': 'Administration',
            'login.html': 'Connexion',
            'register.html': 'Inscription'
        };

        if (pageTitles[currentPage]) {
            document.title = `${pageTitles[currentPage]} - Bibliothèque EMSI`;
        }
    }

    static setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        
        // Save to settings
        const settings = Storage.getSettings();
        settings.theme = theme;
        Storage.setSettings(settings);
    }

    static setLanguage(lang) {
        // Save to settings
        const settings = Storage.getSettings();
        settings.language = lang;
        Storage.setSettings(settings);
        
        // Reload page to apply language
        window.location.reload();
    }

    // Modal management
    static showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
            
            // Focus first input if exists
            const firstInput = modal.querySelector('input, select, textarea');
            if (firstInput) {
                setTimeout(() => firstInput.focus(), 100);
            }
        }
    }

    static hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    static closeAllModals() {
        document.querySelectorAll('.modal.active').forEach(modal => {
            modal.classList.remove('active');
        });
        document.body.style.overflow = '';
    }

    static showCustomModal(title, content, buttons = []) {
        // Create modal container
        const modalId = 'custom-modal';
        let modal = document.getElementById(modalId);
        
        if (!modal) {
            modal = document.createElement('div');
            modal.id = modalId;
            modal.className = 'modal';
            document.body.appendChild(modal);
        }

        // Create modal content
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>${title}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    ${content}
                </div>
                ${buttons.length > 0 ? `
                    <div class="modal-footer">
                        ${buttons.map(btn => `
                            <button class="btn ${btn.class}" data-action="${typeof btn.action === 'string' ? btn.action : ''}">
                                ${btn.text}
                            </button>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
        `;

        // Add event listeners
        const closeBtn = modal.querySelector('.modal-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.hideModal(modalId));
        }

        buttons.forEach((btn, index) => {
            const button = modal.querySelector(`.modal-footer .btn:nth-child(${index + 1})`);
            if (button && typeof btn.action === 'function') {
                button.addEventListener('click', btn.action);
            } else if (button && btn.action === 'close') {
                button.addEventListener('click', () => this.hideModal(modalId));
            }
        });

        // Show modal
        this.showModal(modalId);
    }

    // Toast notifications
    static showToast(message, type = 'info', duration = 3000) {
        // Create toast container if not exists
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            document.body.appendChild(container);
        }

        // Create toast
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-icon">
                <i class="fas fa-${this.getToastIcon(type)}"></i>
            </div>
            <div class="toast-message">${message}</div>
            <button class="toast-close">&times;</button>
        `;

        container.appendChild(toast);

        // Animate in
        requestAnimationFrame(() => {
            toast.classList.add('show');
        });

        // Auto remove
        const removeToast = () => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        };

        setTimeout(removeToast, duration);

        // Close button
        const closeBtn = toast.querySelector('.toast-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', removeToast);
        }
    }

    static getToastIcon(type) {
        const icons = {
            'success': 'check-circle',
            'error': 'exclamation-circle',
            'warning': 'exclamation-triangle',
            'info': 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    // Loading states
    static showLoading(selector = 'body') {
        const element = document.querySelector(selector);
        if (element) {
            const loading = document.createElement('div');
            loading.className = 'loading-overlay';
            loading.innerHTML = `
                <div class="loading-spinner">
                    <i class="fas fa-spinner fa-spin"></i>
                    <span>Chargement...</span>
                </div>
            `;
            element.appendChild(loading);
        }
    }

    static hideLoading(selector = 'body') {
        const element = document.querySelector(selector);
        if (element) {
            const loading = element.querySelector('.loading-overlay');
            if (loading) {
                loading.remove();
            }
        }
    }

    static setButtonLoading(button, isLoading) {
        if (!button) return;

        if (isLoading) {
            button.dataset.originalText = button.innerHTML;
            button.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            button.disabled = true;
        } else {
            if (button.dataset.originalText) {
                button.innerHTML = button.dataset.originalText;
                delete button.dataset.originalText;
            }
            button.disabled = false;
        }
    }

    // Form validation
    static validateForm(form) {
        const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
        let isValid = true;
        const errors = [];

        inputs.forEach(input => {
            input.classList.remove('error');
            
            if (!input.value.trim()) {
                isValid = false;
                input.classList.add('error');
                errors.push(`Le champ "${input.name || input.id}" est requis`);
            } else if (input.type === 'email' && !this.isValidEmail(input.value)) {
                isValid = false;
                input.classList.add('error');
                errors.push('Format d\'email invalide');
            } else if (input.type === 'password' && input.value.length < 6) {
                isValid = false;
                input.classList.add('error');
                errors.push('Le mot de passe doit contenir au moins 6 caractères');
            }
        });

        return { isValid, errors };
    }

    static isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    static showFormErrors(form, errors) {
        // Clear existing error messages
        form.querySelectorAll('.error-message').forEach(el => el.remove());

        errors.forEach(error => {
            const errorEl = document.createElement('div');
            errorEl.className = 'error-message';
            errorEl.textContent = error;
            form.appendChild(errorEl);
        });
    }

    // Data display helpers
    static formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    static formatDateTime(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    static truncateText(text, maxLength = 100) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    static showEmptyState(container, message = 'Aucune donnée disponible', icon = 'inbox') {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-${icon}"></i>
                <p>${message}</p>
            </div>
        `;
    }

    // Search results display
    static showSearchResults(results) {
        const modalContent = `
            <div class="search-results">
                <h4><i class="fas fa-search"></i> Résultats de recherche</h4>
                
                ${results.books.length > 0 ? `
                    <div class="results-section">
                        <h5>Livres (${results.books.length})</h5>
                        <div class="results-list">
                            ${results.books.map(book => `
                                <div class="result-item" data-type="book" data-id="${book.id}">
                                    <i class="fas fa-book"></i>
                                    <div class="result-info">
                                        <strong>${book.title}</strong>
                                        <small>${book.author}</small>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                
                ${results.users.length > 0 ? `
                    <div class="results-section">
                        <h5>Utilisateurs (${results.users.length})</h5>
                        <div class="results-list">
                            ${results.users.map(user => `
                                <div class="result-item" data-type="user" data-id="${user.id}">
                                    <i class="fas fa-user"></i>
                                    <div class="result-info">
                                        <strong>${user.firstName} ${user.lastName}</strong>
                                        <small>${user.email}</small>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                
                ${results.loans.length > 0 ? `
                    <div class="results-section">
                        <h5>Emprunts (${results.loans.length})</h5>
                        <div class="results-list">
                            ${results.loans.map(loan => {
                                const book = Storage.getBookById(loan.bookId);
                                const user = Storage.getUserById(loan.userId);
                                return `
                                    <div class="result-item" data-type="loan" data-id="${loan.id}">
                                        <i class="fas fa-exchange-alt"></i>
                                        <div class="result-info">
                                            <strong>${book?.title || 'Livre inconnu'}</strong>
                                            <small>Par: ${user ? `${user.firstName} ${user.lastName}` : 'Utilisateur inconnu'}</small>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                ` : ''}
                
                ${results.books.length === 0 && results.users.length === 0 && results.loans.length === 0 ? `
                    <div class="no-results">
                        <i class="fas fa-search"></i>
                        <p>Aucun résultat trouvé</p>
                    </div>
                ` : ''}
            </div>
        `;

        this.showCustomModal('Résultats de Recherche', modalContent, [
            { text: 'Fermer', class: 'btn-secondary', action: 'close' }
        ]);

        // Add click handlers to result items
        setTimeout(() => {
            document.querySelectorAll('.result-item').forEach(item => {
                item.addEventListener('click', () => {
                    const type = item.dataset.type;
                    const id = parseInt(item.dataset.id);
                    
                    this.handleSearchResultClick(type, id);
                    this.hideModal('custom-modal');
                });
            });
        }, 100);
    }

    static handleSearchResultClick(type, id) {
        switch (type) {
            case 'book':
                if (window.Books && typeof window.Books.viewBook === 'function') {
                    window.Books.viewBook(id);
                }
                break;
            case 'user':
                // TODO: Implement user view
                this.showToast('Affichage utilisateur à implémenter', 'info');
                break;
            case 'loan':
                if (window.Loans && typeof window.Loans.viewLoan === 'function') {
                    window.Loans.viewLoan(id);
                }
                break;
        }
    }

    // Utility functions
    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    static throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    static copyToClipboard(text) {
        navigator.clipboard.writeText(text)
            .then(() => this.showToast('Copié dans le presse-papier', 'success'))
            .catch(err => {
                console.error('Erreur de copie:', err);
                this.showToast('Erreur lors de la copie', 'error');
            });
    }

    static downloadFile(filename, content, type = 'text/plain') {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

// Initialize UI when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    UI.init();
});