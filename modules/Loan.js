export default class Loan {
    constructor(id, userId, bookId, dateEmprunt) {
        this.id = id;
        this.userId = userId;
        this.bookId = bookId;
        this.dateEmprunt = dateEmprunt;
        this.dateRetourPrevu = this.calculerDateRetour();
        this.dateRetour = null;
        this.estEnRetard = false;
    }

    calculerDateRetour() {
        const date = new Date(this.dateEmprunt);
        date.setDate(date.getDate() + 21);
        return date;
    }

    calculerRetard() {
        if (this.dateRetour) {
            if (this.dateRetour > this.dateRetourPrevu) {
                return Math.ceil((this.dateRetour - this.dateRetourPrevu) / (1000 * 60 * 60 * 24));
            }
            return 0;
        }
        
        const aujourdhui = new Date();
        if (aujourdhui > this.dateRetourPrevu) {
            return Math.ceil((aujourdhui - this.dateRetourPrevu) / (1000 * 60 * 60 * 24));
        }
        return 0;
    }
}