import Book from './Book.js';
import User from './User.js';
import Loan from './Loan.js';

export default class Library {
    constructor() {
        this.livres = new Map();
        this.utilisateurs = new Map();
        this.emprunts = new Map();
        this.nextBookId = 1;
        this.nextUserId = 1;
        this.nextLoanId = 1;
        this.chargerDonnees();
    }

    ajouterLivre(titre, auteur, annee, genre, isbn, quantite) {
        const livre = new Book(
            this.nextBookId++,
            titre,
            auteur,
            annee,
            genre,
            isbn,
            quantite
        );
        this.livres.set(livre.id, livre);
        this.sauvegarderDonnees();
        return livre;
    }

    inscrireUtilisateur(nom, email, password, role = 'membre') {
        const user = new User(
            this.nextUserId++,
            nom,
            email,
            password,
            role
        );
        this.utilisateurs.set(user.id, user);
        this.sauvegarderDonnees();
        return user;
    }

    emprunterLivre(userId, bookId) {
        const user = this.utilisateurs.get(userId);
        const livre = this.livres.get(bookId);

        if (!user || !livre) return null;
        if (!livre.estDisponible()) return null;

        const emprunt = new Loan(
            this.nextLoanId++,
            userId,
            bookId,
            new Date()
        );

        livre.emprunter();
        user.emprunterLivre(bookId);
        this.emprunts.set(emprunt.id, emprunt);
        this.sauvegarderDonnees();

        return emprunt;
    }

    rechercherLivres(term) {
        return Array.from(this.livres.values()).filter(livre =>
            livre.titre.toLowerCase().includes(term.toLowerCase()) ||
            livre.auteur.toLowerCase().includes(term.toLowerCase()) ||
            livre.genre.toLowerCase().includes(term.toLowerCase())
        );
    }

    sauvegarderDonnees() {
        const data = {
            livres: Array.from(this.livres.values()),
            utilisateurs: Array.from(this.utilisateurs.values()),
            emprunts: Array.from(this.emprunts.values()),
            nextIds: {
                livre: this.nextBookId,
                user: this.nextUserId,
                loan: this.nextLoanId
            }
        };
        localStorage.setItem('bibliotheque_data', JSON.stringify(data));
    }

    chargerDonnees() {
        const data = JSON.parse(localStorage.getItem('bibliotheque_data'));
        if (data) {
            data.livres.forEach(livreData => {
                const livre = Object.assign(new Book(), livreData);
                this.livres.set(livre.id, livre);
            });

            data.utilisateurs.forEach(userData => {
                const user = Object.assign(new User(), userData);
                this.utilisateurs.set(user.id, user);
            });

            data.emprunts.forEach(loanData => {
                const loan = Object.assign(new Loan(), loanData);
                this.emprunts.set(loan.id, loan);
            });

            this.nextBookId = data.nextIds.livre;
            this.nextUserId = data.nextIds.user;
            this.nextLoanId = data.nextIds.loan;
        }
    }
}