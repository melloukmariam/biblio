class Loan {
    constructor(user, book, loanDuration = 14) {
        this.id = 'loan_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        this.user = user;
        this.book = book;
        this.loanDate = new Date();
        this.dueDate = new Date();
        this.dueDate.setDate(this.dueDate.getDate() + loanDuration);
        this.returnDate = null;
        this.returned = false;
        this.loanDuration = loanDuration;
    }

    return() {
        this.returnDate = new Date();
        this.returned = true;
    }

    isOverdue() {
        if (this.returned) return false;
        return new Date() > this.dueDate;
    }

    getDaysOverdue() {
        if (!this.isOverdue()) return 0;
        const today = new Date();
        const diffTime = today - this.dueDate;
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    calculateFine() {
        if (!this.isOverdue()) return 0;
        
        const daysOverdue = this.getDaysOverdue();
        const dailyFine = 0.50; // 50 centimes par jour de retard
        return daysOverdue * dailyFine;
    }

    getLoanInfo() {
        return {
            id: this.id,
            user: this.user.name,
            book: this.book.title,
            bookISBN: this.book.isbn,
            loanDate: this.loanDate.toLocaleDateString(),
            dueDate: this.dueDate.toLocaleDateString(),
            returned: this.returned,
            returnDate: this.returnDate ? this.returnDate.toLocaleDateString() : null,
            overdue: this.isOverdue(),
            daysOverdue: this.getDaysOverdue(),
            fine: this.calculateFine().toFixed(2)
        };
    }

    extendLoan(additionalDays = 7) {
        if (this.returned) {
            return { success: false, message: "Livre déjà retourné" };
        }
        
        if (this.isOverdue()) {
            return { success: false, message: "Impossible de prolonger un emprunt en retard" };
        }

        this.dueDate.setDate(this.dueDate.getDate() + additionalDays);
        this.loanDuration += additionalDays;
        
        return { 
            success: true, 
            message: `Emprunt prolongé de ${additionalDays} jours`,
            newDueDate: this.dueDate 
        };
    }
}

class LoanUI {
    static displayUserLoans(loans, containerId = 'user-loans') {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (!loans || loans.length === 0) {
            container.innerHTML = '<h3>Mes Emprunts</h3><p>Aucun emprunt en cours</p>';
            return;
        }

        let html = '<h3>Mes Emprunts</h3><div class="loans-list">';
        
        loans.forEach(loan => {
            const info = loan.getLoanInfo();
            const statusClass = info.overdue ? 'overdue' : (info.returned ? 'returned' : 'active');
            
            html += `
                <div class="loan-item ${statusClass}">
                    <h4>${info.book}</h4>
                    <p><strong>Emprunté le:</strong> ${info.loanDate}</p>
                    <p><strong>À retourner le:</strong> ${info.dueDate}</p>
                    ${info.returned ? 
                        `<p><strong>Retourné le:</strong> ${info.returnDate}</p>` : 
                        ''}
                    
                    ${info.overdue ? 
                        `<p class="warning"><strong>EN RETARD:</strong> ${info.daysOverdue} jour(s)</p>
                         <p class="warning"><strong>Amende:</strong> ${info.fine}€</p>` : 
                        ''}
                    
                    ${!info.returned && !info.overdue ? 
                        `<button onclick="LoanUI.extendLoan('${info.id}')" class="extend-btn">
                            Prolonger (7 jours)
                        </button>` : 
                        ''}
                    
                    ${!info.returned ? 
                        `<button onclick="LoanUI.returnBook('${info.id}')" class="return-btn">
                            Marquer comme retourné
                        </button>` : 
                        ''}
                </div>
            `;
        });

        html += '</div>';
        container.innerHTML = html;
    }

    static displayAllLoans(loans, containerId = 'all-loans') {
        const container = document.getElementById(containerId);
        if (!container) return;

        const activeLoans = loans.filter(loan => !loan.returned);
        const overdueLoans = activeLoans.filter(loan => loan.isOverdue());
        const returnedLoans = loans.filter(loan => loan.returned);

        container.innerHTML = `
            <h3>Gestion des Emprunts</h3>
            
            <div class="loan-stats">
                <div class="stat">
                    <h4>${activeLoans.length}</h4>
                    <p>Emprunts actifs</p>
                </div>
                <div class="stat">
                    <h4>${overdueLoans.length}</h4>
                    <p>En retard</p>
                </div>
                <div class="stat">
                    <h4>${returnedLoans.length}</h4>
                    <p>Retournés</p>
                </div>
            </div>

            <div class="loan-tabs">
                <button onclick="LoanUI.showTab('active-loans')" class="tab-btn active">
                    Emprunts Actifs
                </button>
                <button onclick="LoanUI.showTab('overdue-loans')" class="tab-btn">
                    En Retard
                </button>
                <button onclick="LoanUI.showTab('returned-loans')" class="tab-btn">
                    Historique
                </button>
            </div>

            <div id="active-loans" class="tab-content">
                ${this.renderLoansTable(activeLoans)}
            </div>
            <div id="overdue-loans" class="tab-content" style="display:none">
                ${this.renderLoansTable(overdueLoans)}
            </div>
            <div id="returned-loans" class="tab-content" style="display:none">
                ${this.renderLoansTable(returnedLoans)}
            </div>
        `;
    }

    static renderLoansTable(loans) {
        if (loans.length === 0) {
            return '<p>Aucun emprunt dans cette catégorie</p>';
        }

        let html = '<table class="loans-table"><thead><tr>';
        html += '<th>Utilisateur</th><th>Livre</th><th>Date d\'emprunt</th><th>Date de retour</th><th>Statut</th><th>Actions</th>';
        html += '</tr></thead><tbody>';

        loans.forEach(loan => {
            const info = loan.getLoanInfo();
            html += `
                <tr>
                    <td>${info.user}</td>
                    <td>${info.book}</td>
                    <td>${info.loanDate}</td>
                    <td>${info.dueDate}</td>
                    <td>
                        ${info.returned ? 'Retourné' : 
                          info.overdue ? `<span class="overdue-badge">Retard: ${info.daysOverdue}j</span>` : 
                          'En cours'}
                    </td>
                    <td>
                        ${!info.returned ? `
                            <button onclick="LoanUI.returnBook('${info.id}')" class="small-btn">
                                Retour
                            </button>
                            ${!info.overdue ? `
                                <button onclick="LoanUI.extendLoan('${info.id}')" class="small-btn">
                                    Prolonger
                                </button>
                            ` : ''}
                        ` : ''}
                        <button onclick="LoanUI.viewDetails('${info.id}')" class="small-btn">
                            Détails
                        </button>
                    </td>
                </tr>
            `;
        });

        html += '</tbody></table>';
        return html;
    }

    static showTab(tabId) {
        // Gestion des onglets
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.style.display = 'none';
        });
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        document.getElementById(tabId).style.display = 'block';
        event.target.classList.add('active');
    }

    static extendLoan(loanId) {
        if (confirm("Prolonger l'emprunt de 7 jours supplémentaires ?")) {
            // Appeler loan.extendLoan(7)
            console.log(`Prolongation de l'emprunt ${loanId}`);
            alert("Emprunt prolongé avec succès!");
        }
    }

    static returnBook(loanId) {
        if (confirm("Marquer ce livre comme retourné ?")) {
            // Appeler library.returnBook(loanId)
            console.log(`Retour du livre pour l'emprunt ${loanId}`);
            alert("Livre marqué comme retourné!");
        }
    }

    static viewDetails(loanId) {
        // Afficher les détails d'un emprunt
        alert(`Détails de l'emprunt: ${loanId}\nCette fonctionnalité afficherait plus d'informations.`);
    }
}

// Exemple de données de test
/*
const sampleLoans = [
    new Loan({name: "Jean Dupont"}, 
             {title: "Le Petit Prince", isbn: "123"}, 14),
    new Loan({name: "Marie Curie"}, 
             {title: "1984", isbn: "456"}, 7)
];
*/