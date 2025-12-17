class Library {
    constructor() {
        this.books = new Map(); // ISBN -> Book
        this.users = new Map(); // UserID -> User
        this.loans = new Map(); // LoanID -> Loan
        this.carts = new Map(); // UserID -> Cart
    }

    // Gestion des livres
    addBook(book) {
        this.books.set(book.isbn, book);
        return book;
    }

    removeBook(isbn) {
        return this.books.delete(isbn);
    }

    findBookByISBN(isbn) {
        return this.books.get(isbn);
    }

    findBooksByTitle(title) {
        const searchTerm = title.toLowerCase();
        return Array.from(this.books.values()).filter(book => 
            book.title.toLowerCase().includes(searchTerm)
        );
    }

    findBooksByAuthor(author) {
        const searchTerm = author.toLowerCase();
        return Array.from(this.books.values()).filter(book => 
            book.author.toLowerCase().includes(searchTerm)
        );
    }

    getAllBooks() {
        return Array.from(this.books.values());
    }

    getAvailableBooks() {
        return Array.from(this.books.values()).filter(book => book.isAvailable());
    }

    // Gestion des utilisateurs
    registerUser(user) {
        this.users.set(user.id, user);
        // Créer un panier pour l'utilisateur
        this.carts.set(user.id, new Cart());
        return user;
    }

    getUser(userId) {
        return this.users.get(userId);
    }

    // Gestion des emprunts
    createLoan(userId, bookISBN, loanDuration = 14) {
        const user = this.getUser(userId);
        const book = this.findBookByISBN(bookISBN);

        if (!user || !book) {
            return { success: false, message: "Utilisateur ou livre introuvable" };
        }

        if (!book.isAvailable()) {
            return { success: false, message: "Livre indisponible" };
        }

        const loan = new Loan(user, book, loanDuration);
        this.loans.set(loan.id, loan);
        
        // Marquer le livre comme emprunté
        book.borrow();
        
        // Ajouter le prêt à l'historique de l'utilisateur
        user.addLoan(loan);

        return { success: true, message: "Emprunt créé", loan: loan };
    }

    returnBook(loanId) {
        const loan = this.loans.get(loanId);
        if (!loan) {
            return { success: false, message: "Prêt introuvable" };
        }

        loan.return();
        loan.book.returnBook();
        this.loans.delete(loanId);

        return { success: true, message: "Livre retourné" };
    }

    // Gestion des paniers
    getUserCart(userId) {
        return this.carts.get(userId);
    }

    addToUserCart(userId, bookISBN) {
        const cart = this.carts.get(userId);
        const book = this.findBookByISBN(bookISBN);
        
        if (!cart || !book) {
            return { success: false, message: "Panier ou livre introuvable" };
        }

        return cart.addBook(book);
    }

    checkoutUserCart(userId) {
        const cart = this.carts.get(userId);
        const user = this.getUser(userId);
        
        if (!cart || !user) {
            return { success: false, message: "Panier ou utilisateur introuvable" };
        }

        const result = cart.checkout(user);
        if (result.success) {
            // Créer les prêts pour chaque livre
            result.loans.forEach(loanData => {
                this.createLoan(userId, loanData.book.isbn, loanData.loanDuration);
            });
        }

        return result;
    }

    // Statistiques
    getLibraryStats() {
        const totalBooks = this.books.size;
        const availableBooks = this.getAvailableBooks().length;
        const totalUsers = this.users.size;
        const activeLoans = Array.from(this.loans.values()).filter(loan => !loan.returned).length;

        return {
            totalBooks,
            availableBooks,
            borrowedBooks: totalBooks - availableBooks,
            totalUsers,
            activeLoans
        };
    }
}

class LibraryUI {
    static displayLibraryStats(library, containerId = 'library-stats') {
        const container = document.getElementById(containerId);
        if (!container) return;

        const stats = library.getLibraryStats();
        
        container.innerHTML = `
            <h3>Statistiques de la Bibliothèque</h3>
            <div class="stats-grid">
                <div class="stat-item">
                    <h4>${stats.totalBooks}</h4>
                    <p>Livres au total</p>
                </div>
                <div class="stat-item">
                    <h4>${stats.availableBooks}</h4>
                    <p>Livres disponibles</p>
                </div>
                <div class="stat-item">
                    <h4>${stats.borrowedBooks}</h4>
                    <p>Livres empruntés</p>
                </div>
                <div class="stat-item">
                    <h4>${stats.totalUsers}</h4>
                    <p>Utilisateurs</p>
                </div>
                <div class="stat-item">
                    <h4>${stats.activeLoans}</h4>
                    <p>Emprunts actifs</p>
                </div>
            </div>
        `;
    }

    static displaySearchInterface(containerId = 'search-container') {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = `
            <h3>Rechercher un livre</h3>
            <div class="search-controls">
                <input type="text" id="search-query" placeholder="Titre, auteur ou ISBN">
                <select id="search-type">
                    <option value="title">Par titre</option>
                    <option value="author">Par auteur</option>
                    <option value="isbn">Par ISBN</option>
                </select>
                <button onclick="LibraryUI.performSearch()">Rechercher</button>
            </div>
            <div id="search-results" class="search-results"></div>
        `;
    }

    static performSearch() {
        const query = document.getElementById('search-query').value;
        const type = document.getElementById('search-type').value;
        
        if (!query.trim()) {
            alert("Veuillez entrer un terme de recherche");
            return;
        }

        // Simuler la recherche
        console.log(`Recherche ${type}: ${query}`);
        
        // Afficher des résultats fictifs
        const resultsContainer = document.getElementById('search-results');
        if (resultsContainer) {
            resultsContainer.innerHTML = `
                <h4>Résultats pour "${query}" (${type})</h4>
                <p>3 livres trouvés:</p>
                <ul>
                    <li>Livre 1 - Auteur A</li>
                    <li>Livre 2 - Auteur B</li>
                    <li>Livre 3 - Auteur C</li>
                </ul>
            `;
        }
    }

    static displayQuickActions(containerId = 'quick-actions') {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = `
            <h3>Actions Rapides</h3>
            <div class="action-buttons">
                <button onclick="BookUI.createBookForm('add-book-container')">
                    Ajouter un livre
                </button>
                <button onclick="LibraryUI.showAvailableBooks()">
                    Voir les livres disponibles
                </button>
                <button onclick="LibraryUI.showOverdueLoans()">
                    Voir les retards
                </button>
                <button onclick="NotificationUI.showNotificationPanel()">
                    Notifications
                </button>
            </div>
            <div id="add-book-container"></div>
        `;
    }

    static showAvailableBooks() {
        // Simuler l'affichage des livres disponibles
        alert("Fonctionnalité: Liste des livres disponibles");
    }

    static showOverdueLoans() {
        // Simuler l'affichage des retards
        alert("Fonctionnalité: Liste des emprunts en retard");
    }
}

// Initialisation de la bibliothèque avec des données de test
// const library = new Library();