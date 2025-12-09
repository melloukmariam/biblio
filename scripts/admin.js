import Library from '../modules/Library.js';
import AuthManager from '../modules/AuthManager.js';

class AdminApp {
    constructor() {
        this.library = new Library();
        this.auth = new AuthManager();
        this.initialiser();
    }

    initialiser() {
        // Vérifier les permissions admin
        if (!this.auth.estConnecte() || !this.auth.estAdmin()) {
            window.location.href = 'login.html';
            return;
        }

        this.initialiserDonnees();
        this.initialiserEvenements();
        this.afficherTableauDeBord();
    }

    initialiserDonnees() {
        // Données initiales si nécessaire
    }

    initialiserEvenements() {
        // Navigation
        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', () => {
                const section = item.dataset.section;
                this.afficherSection(section);
            });
        });

        // Ajouter livre
        document.getElementById('addBookBtn').addEventListener('click', () => {
            this.afficherFormulaireLivre();
        });
    }

    afficherSection(section) {
        // Cacher toutes les sections
        document.querySelectorAll('.admin-section').forEach(sec => {
            sec.style.display = 'none';
        });

        // Afficher la section demandée
        document.getElementById(section).style.display = 'block';

        // Mettre à jour le menu actif
        document.querySelectorAll('.menu-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-section="${section}"]`).classList.add('active');

        // Charger les données de la section
        switch(section) {
            case 'books':
                this.afficherLivres();
                break;
            case 'users':
                this.afficherUtilisateurs();
                break;
            case 'loans':
                this.afficherEmprunts();
                break;
        }
    }

    afficherTableauDeBord() {
        const stats = {
            totalLivres: this.library.livres.size,
            livresDisponibles: Array.from(this.library.livres.values())
                .filter(l => l.estDisponible()).length,
            totalUtilisateurs: this.library.utilisateurs.size,
            empruntsActifs: Array.from(this.library.emprunts.values())
                .filter(e => !e.dateRetour).length
        };

        document.getElementById('dashboard').innerHTML = `
            <h2>Tableau de bord</h2>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-number">${stats.totalLivres}</div>
                    <p>Livres total</p>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${stats.livresDisponibles}</div>
                    <p>Livres disponibles</p>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${stats.totalUtilisateurs}</div>
                    <p>Membres</p>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${stats.empruntsActifs}</div>
                    <p>Emprunts actifs</p>
                </div>
            </div>
        `;
    }

    afficherLivres() {
        const livres = Array.from(this.library.livres.values());
        const container = document.getElementById('booksSection');
        
        container.innerHTML = `
            <h2>Gestion des livres</h2>
            <button id="addBookBtn" class="btn btn-success">
                <i class="fas fa-plus"></i> Ajouter un livre
            </button>
            <div class="admin-table-container">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Titre</th>
                            <th>Auteur</th>
                            <th>Genre</th>
                            <th>Disponible</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${livres.map(livre => `
                            <tr>
                                <td>${livre.id}</td>
                                <td>${livre.titre}</td>
                                <td>${livre.auteur}</td>
                                <td>${livre.genre}</td>
                                <td>${livre.quantiteDisponible}/${livre.quantite}</td>
                                <td class="table-actions">
                                    <button class="btn btn-primary" onclick="adminApp.modifierLivre(${livre.id})">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn btn-danger" onclick="adminApp.supprimerLivre(${livre.id})">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        // Réattacher l'événement
        document.getElementById('addBookBtn').addEventListener('click', () => {
            this.afficherFormulaireLivre();
        });
    }

    afficherFormulaireLivre(livre = null) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
        `;

        modal.innerHTML = `
            <div class="modal-content" style="background: white; padding: 30px; border-radius: 10px; width: 500px;">
                <h3>${livre ? 'Modifier' : 'Ajouter'} un livre</h3>
                <form id="bookForm">
                    <div class="form-group">
                        <label>Titre</label>
                        <input type="text" id="titre" value="${livre?.titre || ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Auteur</label>
                        <input type="text" id="auteur" value="${livre?.auteur || ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Année</label>
                        <input type="number" id="annee" value="${livre?.annee || ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Genre</label>
                        <input type="text" id="genre" value="${livre?.genre || ''}" required>
                    </div>
                    <div class="form-group">
                        <label>ISBN</label>
                        <input type="text" id="isbn" value="${livre?.isbn || ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Quantité</label>
                        <input type="number" id="quantite" value="${livre?.quantite || 1}" min="1" required>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn-success">Enregistrer</button>
                        <button type="button" class="btn btn-secondary" onclick="this.closest('.modal').remove()">Annuler</button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(modal);

        // Gérer la soumission
        modal.querySelector('form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.enregistrerLivre(livre?.id);
            modal.remove();
        });
    }

    enregistrerLivre(id = null) {
        const titre = document.getElementById('titre').value;
        const auteur = document.getElementById('auteur').value;
        const annee = parseInt(document.getElementById('annee').value);
        const genre = document.getElementById('genre').value;
        const isbn = document.getElementById('isbn').value;
        const quantite = parseInt(document.getElementById('quantite').value);

        if (id) {
            // Modification
            const livre = this.library.livres.get(id);
            if (livre) {
                livre.titre = titre;
                livre.auteur = auteur;
                livre.annee = annee;
                livre.genre = genre;
                livre.isbn = isbn;
                livre.quantite = quantite;
                this.library.sauvegarderDonnees();
            }
        } else {
            // Ajout
            this.library.ajouterLivre(titre, auteur, annee, genre, isbn, quantite);
        }

        this.afficherLivres();
        alert('Livre enregistré avec succès !');
    }

    supprimerLivre(id) {
        if (confirm('Êtes-vous sûr de vouloir supprimer ce livre ?')) {
            this.library.livres.delete(id);
            this.library.sauvegarderDonnees();
            this.afficherLivres();
            alert('Livre supprimé !');
        }
    }
}

// Initialiser l'application admin
window.adminApp = new AdminApp();