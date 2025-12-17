// Loans management module
class Loans {
    static currentPage = 1;
    static itemsPerPage = 10;
    static currentFilter = 'all';

    static async init() {
        await this.loadLoansTable();
        this.setupEventListeners();
    }

    static async loadLoansTable() {
        try {
            const loans = Storage.getLoans();
            const filteredLoans = this.filterLoansList(loans);
            const paginatedLoans = this.paginateLoans(filteredLoans);
            
            this.renderLoansTable(paginatedLoans);
            
        } catch (error) {
            console.error('Error loading loans:', error);
            UI.showToast('Erreur lors du chargement des emprunts', 'error');
        }
    }

    static filterLoansList(loans) {
        let filtered = [...loans];

        // Apply status filter
        if (this.currentFilter !== 'all') {
            filtered = filtered.filter(loan => loan.status === this.currentFilter);
        }

        // Sort by most recent first
        filtered.sort((a, b) => new Date(b.borrowDate) - new Date(a.borrowDate));

        return filtered;
    }

    static paginateLoans(loans) {
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        return loans.slice(startIndex, endIndex);
    }

    static renderLoansTable(loans) {
        const tbody = document.querySelector('#loans-table tbody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (loans.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">
                        <div class="empty-state">
                            <i class="fas fa-exchange-alt"></i>
                            <p>Aucun emprunt trouvé</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        loans.forEach(loan => {
            const book = Storage.getBookById(loan.bookId);
            const user = Storage.getUserById(loan.userId);
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>#${loan.id}</td>
                <td>
                    ${user ? `${user.firstName} ${user.lastName}` : 'Utilisateur inconnu'}
                    <small class="text-muted">${user?.email || ''}</small>
                </td>
                <td>
                    <strong>${book?.title || 'Livre supprimé'}</strong>
                    <small class="text-muted">${book?.author || ''}</small>
                </td>
                <td>${new Date(loan.borrowDate).toLocaleDateString('fr-FR')}</td>
                <td>${new Date(loan.dueDate).toLocaleDateString('fr-FR')}</td>
                <td>
                    <span class="loan-status ${loan.status}">${this.getStatusLabel(loan)}</span>
                    ${loan.status === 'active' && new Date(loan.dueDate) < new Date() ? 
                        '<span class="overdue-badge">En retard</span>' : ''
                    }
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon view-loan" data-id="${loan.id}" title="Voir détails">
                            <i class="fas fa-eye"></i>
                        </button>
                        ${loan.status === 'active' ? 
                            `<button class="btn-icon return-loan" data-id="${loan.id}" title="Retour">
                                <i class="fas fa-undo"></i>
                            </button>
                            <button class="btn-icon extend-loan" data-id="${loan.id}" title="Prolonger">
                                <i class="fas fa-calendar-plus"></i>
                            </button>` : ''
                        }
                        <button class="btn-icon delete-loan" data-id="${loan.id}" title="Supprimer">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    static getStatusLabel(loan) {
        const statusLabels = {
            'active': 'Actif',
            'returned': 'Retourné',
            'overdue': 'En retard',
            'cancelled': 'Annulé'
        };
        return statusLabels[loan.status] || loan.status;
    }

    static setupEventListeners() {
        // Loan actions (delegated)
        document.addEventListener('click', async (e) => {
            if (e.target.closest('.view-loan')) {
                const loanId = parseInt(e.target.closest('.view-loan').dataset.id);
                await this.viewLoan(loanId);
            }
            
            if (e.target.closest('.return-loan')) {
                const loanId = parseInt(e.target.closest('.return-loan').dataset.id);
                await this.returnLoan(loanId);
            }
            
            if (e.target.closest('.extend-loan')) {
                const loanId = parseInt(e.target.closest('.extend-loan').dataset.id);
                await this.extendLoan(loanId);
            }
            
            if (e.target.closest('.delete-loan')) {
                const loanId = parseInt(e.target.closest('.delete-loan').dataset.id);
                await this.deleteLoan(loanId);
            }
        });

        // Save loan form
        const saveLoanBtn = document.getElementById('save-loan');
        if (saveLoanBtn) {
            saveLoanBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                await this.addLoan();
            });
        }

        // New loan from main button
        const newLoanMainBtn = document.getElementById('new-loan-main-btn');
        if (newLoanMainBtn) {
            newLoanMainBtn.addEventListener('click', () => {
                this.showNewLoanForm();
            });
        }
    }

    static async viewLoan(loanId) {
        try {
            const loan = Storage.getLoanById(loanId);
            if (!loan) {
                throw new Error('Emprunt non trouvé');
            }

            const book = Storage.getBookById(loan.bookId);
            const user = Storage.getUserById(loan.userId);

            const modalContent = `
                <div class="loan-details">
                    <div class="loan-header">
                        <h4><i class="fas fa-handshake"></i> Détails de l'emprunt</h4>
                        <span class="loan-id">#${loan.id}</span>
                    </div>
                    
                    <div class="loan-info-grid">
                        <div class="info-section">
                            <h5><i class="fas fa-book"></i> Livre</h5>
                            <p><strong>${book?.title || 'Livre supprimé'}</strong></p>
                            <p>Auteur: ${book?.author || 'Inconnu'}</p>
                            <p>ISBN: ${book?.isbn || 'Non disponible'}</p>
                        </div>
                        
                        <div class="info-section">
                            <h5><i class="fas fa-user"></i> Emprunteur</h5>
                            <p><strong>${user ? `${user.firstName} ${user.lastName}` : 'Utilisateur inconnu'}</strong></p>
                            <p>Email: ${user?.email || 'Non disponible'}</p>
                            <p>ID: ${user?.studentId || 'Non disponible'}</p>
                        </div>
                        
                        <div class="info-section">
                            <h5><i class="fas fa-calendar"></i> Dates</h5>
                            <p><strong>Emprunté le:</strong> ${new Date(loan.borrowDate).toLocaleDateString('fr-FR')}</p>
                            <p><strong>À rendre le:</strong> ${new Date(loan.dueDate).toLocaleDateString('fr-FR')}</p>
                            ${loan.returnDate ? 
                                `<p><strong>Retourné le:</strong> ${new Date(loan.returnDate).toLocaleDateString('fr-FR')}</p>` : ''
                            }
                        </div>
                        
                        <div class="info-section">
                            <h5><i class="fas fa-info-circle"></i> Statut</h5>
                            <p><span class="loan-status ${loan.status}">${this.getStatusLabel(loan)}</span></p>
                            ${loan.status === 'active' && new Date(loan.dueDate) < new Date() ? 
                                '<p class="overdue-notice"><i class="fas fa-exclamation-triangle"></i> En retard</p>' : ''
                            }
                            ${loan.notes ? `<p><strong>Notes:</strong> ${loan.notes}</p>` : ''}
                        </div>
                    </div>
                    
                    ${loan.history && loan.history.length > 0 ? `
                        <div class="loan-history">
                            <h5><i class="fas fa-history"></i> Historique</h5>
                            <div class="history-list">
                                ${loan.history.map(event => `
                                    <div class="history-item">
                                        <span class="history-date">${new Date(event.date).toLocaleDateString('fr-FR')}</span>
                                        <span class="history-action">${event.action}</span>
                                        <span class="history-details">${event.details || ''}</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
            `;

            UI.showCustomModal('Détails de l\'Emprunt', modalContent, [
                { text: 'Fermer', class: 'btn-secondary', action: 'close' }
            ]);

        } catch (error) {
            console.error('Error viewing loan:', error);
            UI.showToast('Erreur lors de l\'affichage des détails', 'error');
        }
    }

    static async returnLoan(loanId) {
        try {
            const loan = Storage.getLoanById(loanId);
            if (!loan) {
                throw new Error('Emprunt non trouvé');
            }

            if (loan.status !== 'active') {
                UI.showToast('Cet emprunt n\'est pas actif', 'warning');
                return;
            }

            if (confirm('Confirmez-vous le retour de ce livre ?')) {
                const loans = Storage.getLoans();
                const loanIndex = loans.findIndex(l => l.id === loanId);
                
                if (loanIndex !== -1) {
                    loans[loanIndex] = {
                        ...loans[loanIndex],
                        status: 'returned',
                        returnDate: new Date().toISOString(),
                        history: [
                            ...(loans[loanIndex].history || []),
                            {
                                date: new Date().toISOString(),
                                action: 'return',
                                details: 'Livre retourné'
                            }
                        ]
                    };
                    
                    Storage.setLoans(loans);
                    
                    // Update book stats
                    const books = Storage.getBooks();
                    const bookIndex = books.findIndex(b => b.id === loan.bookId);
                    if (bookIndex !== -1) {
                        books[bookIndex].timesBorrowed = (books[bookIndex].timesBorrowed || 0) + 1;
                        Storage.setBooks(books);
                    }

                    // Send notification
                    const user = Storage.getUserById(loan.userId);
                    if (user) {
                        Notifications.create({
                            userId: user.id,
                            type: 'return',
                            title: 'Retour confirmé',
                            message: `Le livre a été retourné avec succès.`,
                            read: false,
                            createdAt: new Date().toISOString()
                        });
                    }

                    // Log activity
                    if (window.Admin && typeof window.Admin.logActivity === 'function') {
                        const book = Storage.getBookById(loan.bookId);
                        window.Admin.logActivity(`Livre retourné: "${book?.title}" par ${user?.firstName} ${user?.lastName}`, 'success', 'undo');
                    }

                    UI.showToast('Livre retourné avec succès', 'success');
                    await this.loadLoansTable();
                    
                    // Refresh books table if exists
                    if (window.Books && typeof window.Books.loadBooksTable === 'function') {
                        await window.Books.loadBooksTable();
                    }
                }
            }

        } catch (error) {
            console.error('Error returning loan:', error);
            UI.showToast('Erreur lors du retour du livre', 'error');
        }
    }

    static async extendLoan(loanId) {
        try {
            const loan = Storage.getLoanById(loanId);
            if (!loan) {
                throw new Error('Emprunt non trouvé');
            }

            if (loan.status !== 'active') {
                UI.showToast('Seuls les emprunts actifs peuvent être prolongés', 'warning');
                return;
            }

            const extensionDays = prompt('Combien de jours supplémentaires souhaitez-vous ajouter ? (max 14 jours)', '7');
            
            if (!extensionDays || isNaN(extensionDays) || parseInt(extensionDays) <= 0) {
                UI.showToast('Nombre de jours invalide', 'warning');
                return;
            }

            const days = parseInt(extensionDays);
            if (days > 14) {
                UI.showToast('La prolongation est limitée à 14 jours maximum', 'warning');
                return;
            }

            const loans = Storage.getLoans();
            const loanIndex = loans.findIndex(l => l.id === loanId);
            
            if (loanIndex !== -1) {
                const currentDueDate = new Date(loans[loanIndex].dueDate);
                currentDueDate.setDate(currentDueDate.getDate() + days);
                
                loans[loanIndex] = {
                    ...loans[loanIndex],
                    dueDate: currentDueDate.toISOString(),
                    history: [
                        ...(loans[loanIndex].history || []),
                        {
                            date: new Date().toISOString(),
                            action: 'extend',
                            details: `Prolongé de ${days} jour(s)`
                        }
                    ]
                };
                
                Storage.setLoans(loans);

                // Send notification
                const user = Storage.getUserById(loan.userId);
                if (user) {
                    Notifications.create({
                        userId: user.id,
                        type: 'extension',
                        title: 'Emprunt prolongé',
                        message: `Votre emprunt a été prolongé de ${days} jour(s). Nouvelle date de retour: ${currentDueDate.toLocaleDateString('fr-FR')}`,
                        read: false,
                        createdAt: new Date().toISOString()
                    });
                }

                // Log activity
                if (window.Admin && typeof window.Admin.logActivity === 'function') {
                    const book = Storage.getBookById(loan.bookId);
                    window.Admin.logActivity(`Emprunt prolongé: "${book?.title}" de ${days} jour(s)`, 'info', 'calendar-plus');
                }

                UI.showToast(`Emprunt prolongé de ${days} jour(s)`, 'success');
                await this.loadLoansTable();
            }

        } catch (error) {
            console.error('Error extending loan:', error);
            UI.showToast('Erreur lors de la prolongation de l\'emprunt', 'error');
        }
    }

    static async deleteLoan(loanId) {
        if (!confirm('Êtes-vous sûr de vouloir supprimer cet emprunt ? Cette action est irréversible.')) {
            return;
        }

        try {
            const loan = Storage.getLoanById(loanId);
            if (!loan) {
                throw new Error('Emprunt non trouvé');
            }

            if (loan.status === 'active') {
                UI.showToast('Impossible de supprimer un emprunt actif', 'error');
                return;
            }

            Storage.deleteLoan(loanId);

            // Log activity
            if (window.Admin && typeof window.Admin.logActivity === 'function') {
                const book = Storage.getBookById(loan.bookId);
                window.Admin.logActivity(`Emprunt supprimé (ID: ${loanId})`, 'warning', 'trash');
            }

            UI.showToast('Emprunt supprimé avec succès', 'success');
            await this.loadLoansTable();

        } catch (error) {
            console.error('Error deleting loan:', error);
            UI.showToast('Erreur lors de la suppression de l\'emprunt', 'error');
        }
    }

    static async addLoan() {
        try {
            const memberId = parseInt(document.getElementById('loan-member').value);
            const bookId = parseInt(document.getElementById('loan-book').value);
            const duration = parseInt(document.getElementById('loan-duration').value) || 14;

            // Validation
            if (!memberId || !bookId) {
                UI.showToast('Veuillez sélectionner un membre et un livre', 'warning');
                return;
            }

            if (duration < 1 || duration > 30) {
                UI.showToast('La durée doit être entre 1 et 30 jours', 'warning');
                return;
            }

            // Check if book is available
            const book = Storage.getBookById(bookId);
            if (!book) {
                throw new Error('Livre non trouvé');
            }

            const loans = Storage.getLoans();
            const activeLoans = loans.filter(loan => 
                loan.bookId === bookId && loan.status === 'active'
            );

            if (activeLoans.length >= (book.copies || 1)) {
                UI.showToast('Tous les exemplaires de ce livre sont déjà empruntés', 'warning');
                return;
            }

            // Check if user has too many active loans
            const userActiveLoans = loans.filter(loan => 
                loan.userId === memberId && loan.status === 'active'
            );

            if (userActiveLoans.length >= 5) {
                UI.showToast('L\'utilisateur a déjà 5 emprunts actifs maximum', 'warning');
                return;
            }

            // Create new loan
            const borrowDate = new Date();
            const dueDate = new Date();
            dueDate.setDate(dueDate.getDate() + duration);

            const newLoan = {
                id: Date.now(),
                userId: memberId,
                bookId: bookId,
                borrowDate: borrowDate.toISOString(),
                dueDate: dueDate.toISOString(),
                status: 'active',
                history: [
                    {
                        date: borrowDate.toISOString(),
                        action: 'create',
                        details: 'Emprunt créé'
                    }
                ],
                createdAt: borrowDate.toISOString(),
                updatedAt: borrowDate.toISOString()
            };

            // Save loan
            Storage.setLoans([...loans, newLoan]);

            // Update book stats
            const books = Storage.getBooks();
            const bookIndex = books.findIndex(b => b.id === bookId);
            if (bookIndex !== -1) {
                books[bookIndex].lastBorrowed = borrowDate.toISOString();
                Storage.setBooks(books);
            }

            // Send notification
            const user = Storage.getUserById(memberId);
            if (user) {
                Notifications.create({
                    userId: user.id,
                    type: 'new_loan',
                    title: 'Nouvel emprunt',
                    message: `Vous avez emprunté "${book.title}". À rendre avant le ${dueDate.toLocaleDateString('fr-FR')}`,
                    read: false,
                    createdAt: new Date().toISOString()
                });
            }

            // Log activity
            if (window.Admin && typeof window.Admin.logActivity === 'function') {
                window.Admin.logActivity(`Nouvel emprunt: "${book.title}" par ${user?.firstName} ${user?.lastName}`, 'success', 'handshake');
            }

            UI.showToast('Emprunt créé avec succès', 'success');
            UI.hideModal('add-loan-modal');

            // Refresh tables
            await this.loadLoansTable();
            if (window.Books && typeof window.Books.loadBooksTable === 'function') {
                await window.Books.loadBooksTable();
            }

            // Reset form
            document.getElementById('add-loan-form').reset();

        } catch (error) {
            console.error('Error adding loan:', error);
            UI.showToast('Erreur lors de la création de l\'emprunt', 'error');
        }
    }

    static showNewLoanForm() {
        // Reset form
        document.getElementById('add-loan-form').reset();
        
        // Load available books and members
        this.loadAvailableBooksForLoan();
        this.loadMembersForLoan();
        
        UI.showModal('add-loan-modal');
    }

    static async loadAvailableBooksForLoan() {
        const books = Storage.getBooks();
        const loans = Storage.getLoans();
        
        const availableBooks = books.filter(book => {
            const activeLoans = loans.filter(loan => 
                loan.bookId === book.id && loan.status === 'active'
            );
            return activeLoans.length < (book.copies || 1);
        });

        const bookSelect = document.getElementById('loan-book');
        if (!bookSelect) return;

        bookSelect.innerHTML = '<option value="">Sélectionner un livre</option>';
        
        availableBooks.forEach(book => {
            const option = document.createElement('option');
            option.value = book.id;
            option.textContent = `${book.title} - ${book.author} (${book.isbn || 'Pas d\'ISBN'})`;
            bookSelect.appendChild(option);
        });
    }

    static async loadMembersForLoan() {
        const users = Storage.getUsers();
        const demoUsers = [
            { id: 1, firstName: 'Étudiant', lastName: 'Demo', email: 'etudiant@emsi.ma', status: 'active' },
            { id: 2, firstName: 'Admin', lastName: 'System', email: 'admin@emsi.ma', status: 'active' }
        ];

        const allUsers = [...demoUsers, ...users].filter(user => user.status === 'active');

        const memberSelect = document.getElementById('loan-member');
        if (!memberSelect) return;

        memberSelect.innerHTML = '<option value="">Sélectionner un membre</option>';
        
        allUsers.forEach(user => {
            const option = document.createElement('option');
            option.value = user.id;
            option.textContent = `${user.firstName} ${user.lastName} - ${user.email}`;
            memberSelect.appendChild(option);
        });
    }

    static async loadRecentLoans() {
        const loans = Storage.getLoans();
        const recentLoans = loans.slice(-5).reverse();
        const container = document.getElementById('recent-loans');
        
        if (!container) return;

        if (recentLoans.length === 0) {
            container.innerHTML = '<p class="empty-state">Aucun emprunt récent</p>';
            return;
        }

        container.innerHTML = '';
        recentLoans.forEach(loan => {
            const book = Storage.getBookById(loan.bookId);
            const user = Storage.getUserById(loan.userId);
            
            if (book && user) {
                const loanItem = document.createElement('div');
                loanItem.className = 'loan-item';
                loanItem.innerHTML = `
                    <div class="loan-details">
                        <h4>${book.title}</h4>
                        <p>${user.firstName} ${user.lastName}</p>
                    </div>
                    <div class="loan-date">${new Date(loan.borrowDate).toLocaleDateString()}</div>
                    <div class="loan-status ${loan.status}">${this.getStatusLabel(loan)}</div>
                `;
                container.appendChild(loanItem);
            }
        });
    }

    static async searchLoans(query) {
        const loans = Storage.getLoans();
        const results = loans.filter(loan => {
            const book = Storage.getBookById(loan.bookId);
            const user = Storage.getUserById(loan.userId);
            
            return (
                book?.title.toLowerCase().includes(query.toLowerCase()) ||
                book?.author.toLowerCase().includes(query.toLowerCase()) ||
                user?.firstName.toLowerCase().includes(query.toLowerCase()) ||
                user?.lastName.toLowerCase().includes(query.toLowerCase()) ||
                user?.email.toLowerCase().includes(query.toLowerCase())
            );
        });

        return results;
    }

    static async getLoanStats() {
        const loans = Storage.getLoans();
        const today = new Date();

        const totalLoans = loans.length;
        const activeLoans = loans.filter(loan => loan.status === 'active').length;
        const returnedLoans = loans.filter(loan => loan.status === 'returned').length;
        
        const overdueLoans = loans.filter(loan => {
            if (loan.status !== 'active') return false;
            const dueDate = new Date(loan.dueDate);
            return dueDate < today;
        }).length;

        // Calculate average loan duration
        const returnedLoansWithDuration = loans.filter(loan => 
            loan.status === 'returned' && loan.borrowDate && loan.returnDate
        );
        
        let avgDuration = 0;
        if (returnedLoansWithDuration.length > 0) {
            const totalDuration = returnedLoansWithDuration.reduce((sum, loan) => {
                const borrowDate = new Date(loan.borrowDate);
                const returnDate = new Date(loan.returnDate);
                const duration = Math.ceil((returnDate - borrowDate) / (1000 * 60 * 60 * 24));
                return sum + duration;
            }, 0);
            avgDuration = Math.round(totalDuration / returnedLoansWithDuration.length);
        }

        return {
            totalLoans,
            activeLoans,
            returnedLoans,
            overdueLoans,
            avgDuration
        };
    }

    static async showReturnBookModal() {
        const loans = Storage.getLoans();
        const activeLoans = loans.filter(loan => loan.status === 'active');

        if (activeLoans.length === 0) {
            UI.showToast('Aucun emprunt actif à retourner', 'info');
            return;
        }

        const modalContent = `
            <div class="return-book-modal">
                <h4><i class="fas fa-undo"></i> Retourner un livre</h4>
                <p>Sélectionnez l'emprunt à retourner :</p>
                
                <div class="active-loans-list">
                    ${activeLoans.map(loan => {
                        const book = Storage.getBookById(loan.bookId);
                        const user = Storage.getUserById(loan.userId);
                        const isOverdue = new Date(loan.dueDate) < new Date();
                        
                        return `
                            <div class="active-loan-item" data-loan-id="${loan.id}">
                                <div class="loan-info">
                                    <strong>${book?.title || 'Livre inconnu'}</strong>
                                    <small>Emprunté par: ${user ? `${user.firstName} ${user.lastName}` : 'Utilisateur inconnu'}</small>
                                    <small>À rendre le: ${new Date(loan.dueDate).toLocaleDateString('fr-FR')}</small>
                                </div>
                                <button class="btn btn-sm ${isOverdue ? 'btn-danger' : 'btn-success'} return-now">
                                    ${isOverdue ? 'Retourner (en retard)' : 'Retourner'}
                                </button>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;

        UI.showCustomModal('Retour de Livre', modalContent, [
            { text: 'Annuler', class: 'btn-secondary', action: 'close' }
        ]);

        // Add event listeners to return buttons
        setTimeout(() => {
            document.querySelectorAll('.return-now').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const loanId = parseInt(e.target.closest('.active-loan-item').dataset.loanId);
                    await this.returnLoan(loanId);
                    UI.hideModal('custom-modal');
                });
            });
        }, 100);
    }

    static async checkOverdueLoans() {
        const loans = Storage.getLoans();
        const today = new Date();

        const overdueLoans = loans.filter(loan => {
            if (loan.status !== 'active') return false;
            const dueDate = new Date(loan.dueDate);
            return dueDate < today;
        });

        // Send notifications for overdue loans
        overdueLoans.forEach(loan => {
            const user = Storage.getUserById(loan.userId);
            const book = Storage.getBookById(loan.bookId);
            
            if (user && book) {
                Notifications.create({
                    userId: user.id,
                    type: 'overdue',
                    title: 'Livre en retard',
                    message: `Le livre "${book.title}" est en retard. Veuillez le retourner dès que possible.`,
                    read: false,
                    createdAt: new Date().toISOString()
                });
            }
        });

        return overdueLoans;
    }
}

// Initialize loans module when on loans page
if (document.getElementById('loans-table')) {
    document.addEventListener('DOMContentLoaded', () => {
        Loans.init();
    });
}