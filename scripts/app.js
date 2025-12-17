// scripts/app.js - Version corrigée et fonctionnelle
class EMSILibraryApp {
    constructor() {
        this.currentUser = null;
        this.isAuthenticated = false;
    }

    async init() {
        console.log('Initializing EMSI Library App...');
        
        try {
            // Vérifier l'authentification
            await this.checkAuthentication();
            
            // Initialiser les modules UI
            this.initializeUI();
            
            // Charger les données selon la page
            await this.loadPageData();
            
            // Configurer les événements
            this.setupEventListeners();
            
            console.log('EMSILibraryApp initialized successfully');
            
        } catch (error) {
            console.error('Error initializing app:', error);
            this.showError('Erreur d\'initialisation');
        }
    }

    async checkAuthentication() {
        // Attendre que Storage soit disponible
        if (typeof Storage === 'undefined') {
            console.warn('Storage module not loaded, using localStorage fallback');
            // Fallback vers localStorage
            const userData = localStorage.getItem('currentUser');
            if (userData) {
                try {
                    this.currentUser = JSON.parse(userData);
                    this.isAuthenticated = true;
                } catch (e) {
                    console.warn('Error parsing user data:', e);
                }
            }
        } else {
            this.currentUser = Storage.getCurrentUser();
            this.isAuthenticated = !!this.currentUser;
        }
        
        // Pages accessibles sans authentification
        const publicPages = ['index.html', 'login.html', 'register.html'];
        const currentPage = this.getCurrentPage();
        
        console.log('Current page:', currentPage, 'User:', this.currentUser);
        
        // Règles de redirection
        if (!this.currentUser && !publicPages.includes(currentPage)) {
            // Rediriger vers login si pas connecté et page non publique
            console.log('Redirecting to login...');
            window.location.href = 'login.html';
            return false;
        }
        
        if (this.currentUser) {
            // Rediriger les non-admins qui tentent d'accéder à admin.html
            if (currentPage === 'admin.html' && this.currentUser.role !== 'admin') {
                window.location.href = 'index.html';
                return false;
            }
            
            // Rediriger les utilisateurs connectés depuis login/register
            if (currentPage === 'login.html' || currentPage === 'register.html') {
                window.location.href = 'index.html';
                return false;
            }
        }
        
        return true;
    }

    getCurrentPage() {
        const path = window.location.pathname;
        return path.split('/').pop() || 'index.html';
    }

    initializeUI() {
        console.log('Initializing UI...');
        
        // Mettre à jour l'interface utilisateur
        if (this.currentUser) {
            this.updateUserInterface();
        }
        
        // Initialiser les composants UI si disponibles
        if (typeof UI !== 'undefined' && UI.init) {
            try {
                UI.init();
            } catch (error) {
                console.error('Error initializing UI:', error);
            }
        }
    }

    async loadPageData() {
        const currentPage = this.getCurrentPage();
        
        switch (currentPage) {
            case 'index.html':
                await this.loadHomePageData();
                break;
            case 'admin.html':
                await this.loadAdminPageData();
                break;
            case 'profile.html':
                await this.loadProfilePageData();
                break;
            default:
                console.log('No specific data loading for page:', currentPage);
        }
    }

    async loadHomePageData() {
        console.log('Loading home page data...');
        
        try {
            // Charger les statistiques
            if (typeof Reports !== 'undefined' && Reports.getDashboardStats) {
                const stats = await Reports.getDashboardStats();
                this.updateStats(stats);
            } else {
                // Fallback: calculer les stats depuis localStorage
                this.updateStats(this.getFallbackStats());
            }
            
            // Charger les livres récents
            if (typeof Books !== 'undefined' && Books.loadRecentBooks) {
                await Books.loadRecentBooks();
            }
            
            // Initialiser le graphique si présent
            if (document.getElementById('stats-chart')) {
                this.initializeChart();
            }
            
        } catch (error) {
            console.error('Error loading home page data:', error);
        }
    }

    getFallbackStats() {
        // Calculer les statistiques depuis localStorage
        const books = JSON.parse(localStorage.getItem('books')) || [];
        const loans = JSON.parse(localStorage.getItem('loans')) || [];
        const users = JSON.parse(localStorage.getItem('users')) || [];
        
        return {
            totalBooks: books.length,
            availableBooks: books.filter(b => b.available).length,
            activeLoans: loans.filter(l => !l.returned).length,
            overdueLoans: loans.filter(l => !l.returned && new Date(l.dueDate) < new Date()).length,
            totalMembers: users.filter(u => u.role === 'user').length
        };
    }

    updateStats(stats) {
        // Mettre à jour les cartes de statistiques
        const elements = {
            'total-books': stats?.totalBooks || 0,
            'available-books': stats?.availableBooks || 0,
            'active-loans': stats?.activeLoans || 0,
            'late-loans': stats?.overdueLoans || 0,
            'statBooks': stats?.totalBooks || 0,
            'statMembers': stats?.totalMembers || 0,
            'statLoans': stats?.activeLoans || 0,
            'statCategories': new Set((JSON.parse(localStorage.getItem('books')) || []).map(b => b.category)).size
        };
        
        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });
    }

    updateUserInterface() {
        // Mettre à jour le nom d'utilisateur dans l'en-tête
        const userElements = document.querySelectorAll('#user-name, #admin-name');
        userElements.forEach(el => {
            if (el) el.textContent = this.currentUser.name;
        });

        // Afficher/masquer les éléments selon le rôle
        if (this.currentUser.role === 'admin') {
            document.querySelectorAll('.admin-only, [data-role="admin"]').forEach(el => {
                el.style.display = 'block';
            });
            document.body.classList.add('role-admin');
        } else {
            document.body.classList.add('role-user');
        }
    }

    setupEventListeners() {
        // Recherche
        const searchBtn = document.getElementById('search-btn');
        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                this.toggleSearch();
            });
        }

        // Recherche de livres
        const searchInput = document.getElementById('searchBooks');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                if (window.filterBooks) {
                    const categorySelect = document.getElementById('filterCategory');
                    window.filterBooks(e.target.value, categorySelect ? categorySelect.value : '');
                }
            });
        }

        // Déconnexion
        const logoutBtn = document.querySelector('.logout, [data-action="logout"]');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.logout();
            });
        }

        // Bouton Ajouter un livre (admin)
        const addBookBtn = document.getElementById('btnAddBook');
        if (addBookBtn) {
            addBookBtn.addEventListener('click', () => {
                if (typeof window.openModal === 'function') {
                    window.openModal('modalAddBook');
                }
            });
        }

        // Charger plus de livres
        const loadMoreBtn = document.getElementById('btnLoadMore');
        if (loadMoreBtn) {
            loadMoreBtn.addEventListener('click', () => {
                if (window.appState && window.appState.currentPage) {
                    window.appState.currentPage++;
                    if (window.renderBooks) window.renderBooks();
                }
            });
        }
    }

    toggleSearch() {
        const searchContainer = document.getElementById('search-container');
        if (searchContainer) {
            searchContainer.classList.toggle('hidden');
            if (!searchContainer.classList.contains('hidden')) {
                const searchInput = document.getElementById('search-input');
                if (searchInput) searchInput.focus();
            }
        }
    }

    logout() {
        // Effacer la session
        if (typeof Storage !== 'undefined' && Storage.clearCurrentUser) {
            Storage.clearCurrentUser();
        }
        
        localStorage.removeItem('currentUser');
        sessionStorage.clear();
        
        // Rediriger vers la page d'accueil
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 500);
    }

    showError(message) {
        // Afficher une erreur à l'utilisateur
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #f8d7da;
            color: #721c24;
            padding: 15px;
            border-radius: 8px;
            border: 1px solid #f5c6cb;
            z-index: 9999;
            max-width: 400px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        `;
        errorDiv.innerHTML = `
            <h4 style="margin: 0 0 5px 0; font-size: 16px;">Erreur</h4>
            <p style="margin: 0; font-size: 14px;">${message}</p>
            <button onclick="this.parentElement.remove()" style="
                background: none;
                border: none;
                color: #721c24;
                position: absolute;
                top: 5px;
                right: 5px;
                cursor: pointer;
                font-size: 20px;
                line-height: 1;
            ">×</button>
        `;
        document.body.appendChild(errorDiv);
        
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.remove();
            }
        }, 5000);
    }

    initializeChart() {
        // Initialiser le graphique avec Chart.js
        if (typeof Chart === 'undefined') {
            console.warn('Chart.js not loaded');
            return;
        }
        
        const ctx = document.getElementById('stats-chart');
        if (!ctx) return;
        
        try {
            const chartCtx = ctx.getContext('2d');
            
            // Données d'exemple
            const data = {
                labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
                datasets: [{
                    label: 'Emprunts',
                    data: [12, 19, 15, 25, 22, 30, 18],
                    borderColor: '#4f46e5',
                    backgroundColor: 'rgba(79, 70, 229, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            };

            new Chart(chartCtx, {
                type: 'line',
                data: data,
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'top',
                        }
                    }
                }
            });
        } catch (error) {
            console.error('Error initializing chart:', error);
        }
    }
}

// Initialisation de l'application
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing EMSI Library App...');
    
    // Attendre un peu pour que les modules soient chargés
    setTimeout(() => {
        try {
            // Créer et initialiser l'application
            window.EMSILibraryApp = new EMSILibraryApp();
            window.EMSILibraryApp.init().catch(error => {
                console.error('Failed to initialize app:', error);
            });
        } catch (error) {
            console.error('Fatal error initializing app:', error);
            // Fallback: afficher au moins la page
            const header = document.getElementById('main-header');
            if (header && header.innerHTML.trim() === '') {
                header.innerHTML = `
                    <div class="container">
                        <div class="logo">
                            <i class="fas fa-book"></i>
                            <span>Bibliothèque EMSI</span>
                        </div>
                        <nav>
                            <a href="index.html">Accueil</a>
                            <a href="login.html">Connexion</a>
                            <a href="register.html">Inscription</a>
                        </nav>
                    </div>
                `;
            }
        }
    }, 100);
});

// Exporter pour utilisation globale
console.log('EMSILibraryApp module loaded');