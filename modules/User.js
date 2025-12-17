class User {
    constructor(id, name, email, role = 'member') {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role; // 'member', 'librarian', 'admin'
        this.registeredDate = new Date();
        this.loans = [];
        this.fines = 0;
        this.active = true;
        this.preferences = {
            notifications: true,
            emailNotifications: true,
            maxLoanDays: 14
        };
    }

    addLoan(loan) {
        this.loans.push(loan);
    }

    removeLoan(loanId) {
        this.loans = this.loans.filter(loan => loan.id !== loanId);
    }

    getActiveLoans() {
        return this.loans.filter(loan => !loan.returned);
    }

    getOverdueLoans() {
        return this.loans.filter(loan => loan.isOverdue() && !loan.returned);
    }

    getTotalFines() {
        let total = this.fines;
        this.getOverdueLoans().forEach(loan => {
            total += loan.calculateFine();
        });
        return total;
    }

    canBorrowMoreBooks(maxBooks = 5) {
        return this.getActiveLoans().length < maxBooks;
    }

    addFine(amount) {
        this.fines += amount;
        return this.fines;
    }

    payFine(amount) {
        if (amount <= this.fines) {
            this.fines -= amount;
            return { success: true, remaining: this.fines };
        }
        return { success: false, message: "Montant supérieur à l'amende due" };
    }

    updatePreferences(newPreferences) {
        this.preferences = { ...this.preferences, ...newPreferences };
        return this.preferences;
    }

    getUserInfo() {
        return {
            id: this.id,
            name: this.name,
            email: this.email,
            role: this.role,
            registeredDate: this.registeredDate.toLocaleDateString(),
            activeLoans: this.getActiveLoans().length,
            overdueLoans: this.getOverdueLoans().length,
            totalFines: this.getTotalFines().toFixed(2),
            canBorrow: this.canBorrowMoreBooks(),
            maxBooks: 5 - this.getActiveLoans().length
        };
    }

    isLibrarian() {
        return this.role === 'librarian' || this.role === 'admin';
    }

    isAdmin() {
        return this.role === 'admin';
    }
}

class UserManager {
    constructor() {
        this.users = new Map();
        this.currentUser = null;
    }

    registerUser(name, email, role = 'member') {
        const id = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        const user = new User(id, name, email, role);
        this.users.set(id, user);
        return user;
    }

    login(email) {
        const user = Array.from(this.users.values()).find(u => u.email === email);
        if (user && user.active) {
            this.currentUser = user;
            return { success: true, user: user };
        }
        return { success: false, message: "Utilisateur non trouvé ou désactivé" };
    }

    logout() {
        this.currentUser = null;
    }

    getUser(userId) {
        return this.users.get(userId);
    }

    getAllUsers() {
        return Array.from(this.users.values());
    }

    updateUser(userId, updates) {
        const user = this.users.get(userId);
        if (user) {
            Object.assign(user, updates);
            return user;
        }
        return null;
    }

    deactivateUser(userId) {
        const user = this.users.get(userId);
        if (user) {
            user.active = false;
            return true;
        }
        return false;
    }

    getUsersWithOverdueLoans() {
        return this.getAllUsers().filter(user => user.getOverdueLoans().length > 0);
    }

    getStatistics() {
        const allUsers = this.getAllUsers();
        return {
            totalUsers: allUsers.length,
            activeUsers: allUsers.filter(u => u.active).length,
            members: allUsers.filter(u => u.role === 'member').length,
            librarians: allUsers.filter(u => u.role === 'librarian').length,
            admins: allUsers.filter(u => u.role === 'admin').length,
            usersWithOverdue: this.getUsersWithOverdueLoans().length,
            totalFines: allUsers.reduce((sum, user) => sum + user.getTotalFines(), 0)
        };
    }
}

class UserUI {
    static displayLoginForm(containerId = 'login-container') {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = `
            <div class="login-form">
                <h3>Connexion à la Bibliothèque</h3>
                <div class="form-group">
                    <label for="login-email">Email:</label>
                    <input type="email" id="login-email" placeholder="votre@email.com" required>
                </div>
                <div class="form-group">
                    <label for="login-password">Mot de passe:</label>
                    <input type="password" id="login-password" placeholder="Votre mot de passe" required>
                </div>
                <button onclick="UserUI.login()">Se connecter</button>
                <p class="register-link">
                    Nouveau ? <a href="#" onclick="UserUI.showRegisterForm()">Créer un compte</a>
                </p>
            </div>
        `;
    }

    static displayRegisterForm(containerId = 'register-container') {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = `
            <div class="register-form">
                <h3>Créer un compte</h3>
                <div class="form-group">
                    <label for="register-name">Nom complet:</label>
                    <input type="text" id="register-name" placeholder="Jean Dupont" required>
                </div>
                <div class="form-group">
                    <label for="register-email">Email:</label>
                    <input type="email" id="register-email" placeholder="jean.dupont@email.com" required>
                </div>
                <div class="form-group">
                    <label for="register-password">Mot de passe:</label>
                    <input type="password" id="register-password" placeholder="Minimum 8 caractères" required>
                </div>
                <div class="form-group">
                    <label for="register-confirm">Confirmer le mot de passe:</label>
                    <input type="password" id="register-confirm" placeholder="Retapez votre mot de passe" required>
                </div>
                <button onclick="UserUI.register()">S'inscrire</button>
                <p class="login-link">
                    Déjà inscrit ? <a href="#" onclick="UserUI.showLoginForm()">Se connecter</a>
                </p>
            </div>
        `;
    }

    static displayUserProfile(user, containerId = 'user-profile') {
        const container = document.getElementById(containerId);
        if (!container) return;

        const info = user.getUserInfo();
        
        container.innerHTML = `
            <div class="profile-card">
                <div class="profile-header">
                    <h3>Mon Profil</h3>
                    <button onclick="UserUI.editProfile()" class="edit-btn">✏️</button>
                </div>
                
                <div class="profile-info">
                    <p><strong>Nom:</strong> ${info.name}</p>
                    <p><strong>Email:</strong> ${info.email}</p>
                    <p><strong>Rôle:</strong> ${info.role}</p>
                    <p><strong>Membre depuis:</strong> ${info.registeredDate}</p>
                </div>
                
                <div class="profile-stats">
                    <div class="stat">
                        <h4>${info.activeLoans}</h4>
                        <p>Emprunts actifs</p>
                    </div>
                    <div class="stat">
                        <h4>${info.overdueLoans}</h4>
                        <p>En retard</p>
                    </div>
                    <div class="stat">
                        <h4>${info.maxBooks}</h4>
                        <p>Livres disponibles à emprunter</p>
                    </div>
                    <div class="stat">
                        <h4>${info.totalFines}€</h4>
                        <p>Amendes dues</p>
                    </div>
                </div>
                
                ${info.totalFines > 0 ? 
                    `<div class="fines-section">
                        <p class="warning">Vous avez des amendes impayées</p>
                        <button onclick="UserUI.payFines()">Payer les amendes</button>
                    </div>` : 
                    ''}
                
                <div class="profile-actions">
                    <button onclick="UserUI.showMyLoans()">Mes emprunts</button>
                    <button onclick="UserUI.showPreferences()">Préférences</button>
                    <button onclick="UserUI.logout()" class="logout-btn">Déconnexion</button>
                </div>
            </div>
        `;
    }

    static displayUserList(users, containerId = 'user-list') {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = `
            <h3>Gestion des Utilisateurs (${users.length})</h3>
            <div class="user-controls">
                <input type="text" id="user-search" placeholder="Rechercher un utilisateur...">
                <button onclick="UserUI.searchUsers()">Rechercher</button>
                <button onclick="UserUI.showAddUserForm()">+ Ajouter un utilisateur</button>
            </div>
            <div id="add-user-form" style="display:none; margin: 20px 0;">
                <!-- Formulaire d'ajout d'utilisateur -->
            </div>
            <div class="users-table">
                ${this.renderUsersTable(users)}
            </div>
        `;
    }

    static renderUsersTable(users) {
        if (users.length === 0) {
            return '<p>Aucun utilisateur</p>';
        }

        let html = '<table class="users-table"><thead><tr>';
        html += '<th>Nom</th><th>Email</th><th>Rôle</th><th>Emprunts actifs</th><th>En retard</th><th>Amendes</th><th>Statut</th><th>Actions</th>';
        html += '</tr></thead><tbody>';

        users.forEach(user => {
            const info = user.getUserInfo();
            html += `
                <tr>
                    <td>${info.name}</td>
                    <td>${info.email}</td>
                    <td>
                        <span class="role-badge ${info.role}">${info.role}</span>
                    </td>
                    <td>${info.activeLoans}</td>
                    <td>${info.overdueLoans}</td>
                    <td>${info.totalFines}€</td>
                    <td>
                        <span class="status-badge ${user.active ? 'active' : 'inactive'}">
                            ${user.active ? 'Actif' : 'Inactif'}
                        </span>
                    </td>
                    <td>
                        <button onclick="UserUI.viewUser('${info.id}')" class="small-btn">
                            Voir
                        </button>
                        <button onclick="UserUI.editUser('${info.id}')" class="small-btn">
                            Modifier
                        </button>
                        ${user.active ? 
                            `<button onclick="UserUI.deactivateUser('${info.id}')" class="small-btn warning">
                                Désactiver
                            </button>` : 
                            `<button onclick="UserUI.activateUser('${info.id}')" class="small-btn">
                                Activer
                            </button>`}
                    </td>
                </tr>
            `;
        });

        html += '</tbody></table>';
        return html;
    }

    static login() {
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        if (!email || !password) {
            alert("Veuillez remplir tous les champs");
            return;
        }

        // Simulation de connexion
        console.log(`Connexion avec email: ${email}`);
        
        // Dans la réalité, vous vérifieriez le mot de passe
        alert("Connexion réussie! (simulation)");
        
        // Rediriger vers le tableau de bord
        UserUI.showDashboard();
    }

    static register() {
        const name = document.getElementById('register-name').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const confirm = document.getElementById('register-confirm').value;

        if (!name || !email || !password || !confirm) {
            alert("Veuillez remplir tous les champs");
            return;
        }

        if (password !== confirm) {
            alert("Les mots de passe ne correspondent pas");
            return;
        }

        if (password.length < 8) {
            alert("Le mot de passe doit contenir au moins 8 caractères");
            return;
        }

        // Simulation d'inscription
        console.log(`Inscription: ${name} (${email})`);
        alert("Compte créé avec succès! (simulation)");
        
        // Retour à la connexion
        UserUI.showLoginForm();
    }

    static logout() {
        if (confirm("Êtes-vous sûr de vouloir vous déconnecter ?")) {
            // userManager.logout();
            alert("Déconnexion réussie");
            UserUI.showLoginForm();
        }
    }

    static showLoginForm() {
        const container = document.getElementById('main-container');
        if (container) {
            container.innerHTML = '<div id="login-container"></div>';
            UserUI.displayLoginForm();
        }
    }

    static showRegisterForm() {
        const container = document.getElementById('main-container');
        if (container) {
            container.innerHTML = '<div id="register-container"></div>';
            UserUI.displayRegisterForm();
        }
    }

    static showDashboard() {
        // Afficher le tableau de bord principal
        const container = document.getElementById('main-container');
        if (container) {
            container.innerHTML = `
                <div class="dashboard">
                    <div class="sidebar">
                        <h2>📚 Bibliothèque</h2>
                        <ul class="menu">
                            <li onclick="UserUI.showDashboardContent('profile')">👤 Mon Profil</li>
                            <li onclick="UserUI.showDashboardContent('books')">📖 Livres</li>
                            <li onclick="UserUI.showDashboardContent('cart')">🛒 Mon Panier</li>
                            <li onclick="UserUI.showDashboardContent('loans')">📋 Mes Emprunts</li>
                            <li onclick="UserUI.showDashboardContent('notifications')">🔔 Notifications</li>
                            <li onclick="UserUI.showDashboardContent('search')">🔍 Recherche</li>
                            <li onclick="UserUI.logout()">🚪 Déconnexion</li>
                        </ul>
                    </div>
                    <div class="main-content" id="dashboard-content">
                        <!-- Le contenu change ici -->
                        <h2>Bienvenue à la bibliothèque!</h2>
                        <p>Sélectionnez une option dans le menu.</p>
                    </div>
                </div>
            `;
        }
    }

    static showDashboardContent(section) {
        const container = document.getElementById('dashboard-content');
        if (!container) return;

        switch(section) {
            case 'profile':
                // Afficher le profil utilisateur
                container.innerHTML = '<div id="user-profile"></div>';
                // UserUI.displayUserProfile(currentUser);
                break;
            case 'books':
                // Afficher les livres
                container.innerHTML = '<div id="books-container"></div>';
                // BookUI.displayBooks(books);
                break;
            case 'cart':
                // Afficher le panier
                container.innerHTML = '<div id="cart-container"></div>';
                // CartUI.displayCart(cart);
                break;
            case 'loans':
                // Afficher les emprunts
                container.innerHTML = '<div id="user-loans"></div>';
                // LoanUI.displayUserLoans(loans);
                break;
            case 'notifications':
                // Afficher les notifications
                container.innerHTML = '<div id="notification-panel"></div>';
                // NotificationUI.displayNotificationPanel(service, userId);
                break;
            case 'search':
                // Afficher la recherche
                container.innerHTML = '<div id="search-container"></div>';
                // LibraryUI.displaySearchInterface();
                break;
            default:
                container.innerHTML = '<h2>Section non trouvée</h2>';
        }
    }

    static editProfile() {
        alert("Fonctionnalité: Édition du profil");
    }

    static payFines() {
        const amount = prompt("Montant à payer (en €):");
        if (amount && !isNaN(amount)) {
            // user.payFine(parseFloat(amount));
            alert(`Paiement de ${amount}€ effectué!`);
        }
    }

    static showMyLoans() {
        alert("Fonctionnalité: Affichage de mes emprunts");
    }

    static showPreferences() {
        alert("Fonctionnalité: Préférences utilisateur");
    }

    static searchUsers() {
        alert("Fonctionnalité: Recherche d'utilisateurs");
    }

    static showAddUserForm() {
        alert("Fonctionnalité: Formulaire d'ajout d'utilisateur");
    }

    static viewUser(userId) {
        alert(`Fonctionnalité: Voir utilisateur ${userId}`);
    }

    static editUser(userId) {
        alert(`Fonctionnalité: Modifier utilisateur ${userId}`);
    }

    static deactivateUser(userId) {
        if (confirm("Désactiver cet utilisateur ?")) {
            // userManager.deactivateUser(userId);
            alert("Utilisateur désactivé");
        }
    }

    static activateUser(userId) {
        // userManager.updateUser(userId, { active: true });
        alert("Utilisateur activé");
    }
}

// Initialisation
// const userManager = new UserManager();