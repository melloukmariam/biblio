export default class User {
    constructor(id, nom, email, password, role = 'membre') {
        this.id = id;
        this.nom = nom;
        this.email = email;
        this.password = password;
        this.role = role;
        this.dateInscription = new Date();
        this.livresEmpruntes = [];
        this.isActive = true;
    }

    emprunterLivre(livreId) {
        if (this.livresEmpruntes.length < 5) {
            this.livresEmpruntes.push({
                livreId,
                dateEmprunt: new Date(),
                dateRetourPrevu: this.calculerDateRetour()
            });
            return true;
        }
        return false;
    }

    calculerDateRetour() {
        const date = new Date();
        date.setDate(date.getDate() + 21);
        return date;
    }

    toJSON() {
        return {
            ...this,
            dateInscription: this.dateInscription.toISOString()
        };
    }

    static fromJSON(data) {
        const user = new User(
            data.id,
            data.nom,
            data.email,
            data.password,
            data.role
        );
        user.dateInscription = new Date(data.dateInscription);
        user.livresEmpruntes = data.livresEmpruntes || [];
        user.isActive = data.isActive !== false;
        return user;
    }
}