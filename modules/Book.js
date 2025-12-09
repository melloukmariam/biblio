export default class Book {
    constructor(id, titre, auteur, annee, genre, isbn, quantite = 1) {
        this.id = id;
        this.titre = titre;
        this.auteur = auteur;
        this.annee = annee;
        this.genre = genre;
        this.isbn = isbn;
        this.quantite = quantite;
        this.quantiteDisponible = quantite;
        this.dateAjout = new Date();
        this.notes = [];
    }

    estDisponible() {
        return this.quantiteDisponible > 0;
    }

    emprunter() {
        if (this.estDisponible()) {
            this.quantiteDisponible--;
            return true;
        }
        return false;
    }

    retourner() {
        if (this.quantiteDisponible < this.quantite) {
            this.quantiteDisponible++;
            return true;
        }
        return false;
    }

    getNoteMoyenne() {
        if (this.notes.length === 0) return 0;
        const total = this.notes.reduce((sum, note) => sum + note.note, 0);
        return (total / this.notes.length).toFixed(1);
    }
}