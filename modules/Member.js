export default class Member {
    constructor(id, nom, email, numeroEtudiant) {
        this.id = id;
        this.nom = nom;
        this.email = email;
        this.numeroEtudiant = numeroEtudiant;
        this.dateInscription = new Date();
        this.empruntsActifs = 0;
        this.historiqueEmprunts = [];
        this.amendes = 0;
    }

    peutEmprunter() {
        return this.empruntsActifs < 5 && this.amendes === 0;
    }
}