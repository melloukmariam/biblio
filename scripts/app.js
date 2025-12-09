import Library from '../modules/Library.js';
import AuthManager from '../modules/AuthManager.js';

class Application {
    constructor() {
        this.library = new Library();
        this.auth = new AuthManager();
        this.initialiser();
    }

    initialiser() {
        this.verifierAuthentification();
        this.initialiserDonneesTest();
        this.initialiserEvenements();
        this.afficherLivres();
        this.afficherStats();
    }

    verifierAuthentification() {
        if (!this.auth.estConnecte()) {
            window.location.href = 'login.html';
        }
        
        // Afficher le nom de l'utilisateur
        if (this.auth.currentUser) {
            document.getElementById('userName').textContent = this.auth.currentUser.nom;
        }
    }

    initialiserDonneesTest() {
        if (this.library.livres.size === 0) {
            const livresTest = [
                ['Le Petit Prince', 'Antoine de Saint-Exupéry', 1943, 'Littérature', '9782070612758', 5],
                ['1984', 'George Orwell', 1949, 'Science-Fiction', '9782070368228', 3],
                ['L\'Étranger', 'Albert Camus', 1942, 'Philosophie', '9782070360024', 4],
                ['Harry Potter', 'J.K. Rowling', 1997, 'Fantasy', '9782070584628', 6],
                ['Dune', 'Frank Herbert', 1965, 'Science-Fiction', '9782290114707', 2]
            ];

            livresTest.forEach(livre => {
                this.library.ajouterLivre(...livre);
            });
        }
    }

    initialiserEvenements() {
        // Recherche
        document.getElementById('searchBtn').addEventListener('click', () => this.rechercher());
        document.getElementById('searchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.rechercher();
        });

        // Déconnexion
        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.auth.deconnecter();
            window.location.href = 'login.html';
        });

        // Admin link
        if (this.auth.estAdmin()) {
            document.getElementById('adminLink').style.display = 'block';
        }
    }

    rechercher() {
        const searchTerm = document.getElementById('searchInput').value;
        const results = this.library.rechercherLivres(searchTerm);
        this.afficherLivres(results);
    }

    afficherLivres(livres = null) {
        const livresArray = livres || Array.from(this.library.livres.values());
        const container = document.getElementById('booksGrid');
        
        if (livresArray.length === 0) {
            container.innerHTML = '<p class="no-books">Aucun livre trouvé</p>';
            return;
        }

        container.innerHTML = livresArray.map(livre => `
            <div class="book-card">
                <div class="book-header">
                    <h3 class="book-title">${livre.titre}</h3>
                    <p class="book-author">${livre.auteur}</p>
                </div>
                <div class="book-info">
                    <p><strong>Genre:</strong> ${livre.genre}</p>
                    <p><strong>Année:</strong> ${livre.annee}</p>
                    <p><strong>Disponible:</strong> ${livre.quantiteDisponible}/${livre.quantite}</p>
                    <span class="book-status ${livre.estDisponible() ? 'available' : 'unavailable'}">
                        ${livre.estDisponible() ? 'Disponible' : 'Indisponible'}
                    </span>
                </div>
                <div class="book-actions">
                    <button class="btn btn-primary" onclick="app.emprunterLivre(${livre.id})" 
                            ${!livre.estDisponible() ? 'disabled' : ''}>
                        <i class="fas fa-book"></i> Emprunter
                    </button>
                </div>
            </div>
        `).join('');
    }

    afficherStats() {
        const totalLivres = this.library.livres.size;
        const livresDisponibles = Array.from(this.library.livres.values())
            .filter(l => l.estDisponible()).length;
        const totalUtilisateurs = this.library.utilisateurs.size;
        
        document.getElementById('statsGrid').innerHTML = `
            <div class="stat-card">
                <div class="stat-number">${totalLivres}</div>
                <p>Livres total</p>
            </div>
            <div class="stat-card">
                <div class="stat-number">${livresDisponibles}</div>
                <p>Livres disponibles</p>
            </div>
            <div class="stat-card">
                <div class="stat-number">${totalUtilisateurs}</div>
                <p>Membres</p>
            </div>
        `;
    }

    emprunterLivre(bookId) {
        if (!this.auth.currentUser) {
            alert('Veuillez vous connecter');
            return;
        }

        const emprunt = this.library.emprunterLivre(this.auth.currentUser.id, bookId);
        if (emprunt) {
            alert('Livre emprunté avec succès !');
            this.afficherLivres();
            this.afficherStats();
        } else {
            alert('Impossible d\'emprunter ce livre');
        }
    }
}

// Initialiser l'application
window.app = new Application();