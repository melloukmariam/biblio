// Books management module
class Books {
    static currentPage = 1;
    static itemsPerPage = 10;
    static currentFilter = 'all';
    static currentSearch = '';

    static async init() {
        await this.loadBooksTable();
        this.setupEventListeners();
    }

    static async loadBooksTable() {
        try {
            const books = Storage.getBooks();
            const filteredBooks = this.filterBooksList(books);
            const paginatedBooks = this.paginateBooks(filteredBooks);
            
            this.renderBooksTable(paginatedBooks);
            this.renderPagination(filteredBooks.length);
            
        } catch (error) {
            console.error('Error loading books:', error);
            UI.showToast('Erreur lors du chargement des livres', 'error');
        }
    }

    static filterBooksList(books) {
        let filtered = [...books];

        // Apply search filter
        if (this.currentSearch) {
            filtered = filtered.filter(book =>
                book.title.toLowerCase().includes(this.currentSearch.toLowerCase()) ||
                book.author.toLowerCase().includes(this.currentSearch.toLowerCase()) ||
                book.isbn?.toLowerCase().includes(this.currentSearch.toLowerCase()) ||
                book.category?.toLowerCase().includes(this.currentSearch.toLowerCase())
            );
        }

        // Apply status filter
        if (this.currentFilter !== 'all') {
            const loans = Storage.getLoans();
            filtered = filtered.filter(book => {
                const activeLoans = loans.filter(loan => 
                    loan.bookId === book.id && loan.status === 'active'
                );
                
                if (this.currentFilter === 'available') {
                    return activeLoans.length === 0;
                } else if (this.currentFilter === 'borrowed') {
                    return activeLoans.length > 0;
                }
                return true;
            });
        }

        return filtered;
    }

    static paginateBooks(books) {
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        return books.slice(startIndex, endIndex);
    }

    static renderBooksTable(books) {
        const tbody = document.querySelector('#books-table tbody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (books.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center">
                        <div class="empty-state">
                            <i class="fas fa-book"></i>
                            <p>Aucun livre trouvé</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        const loans = Storage.getLoans();

        books.forEach(book => {
            const activeLoans = loans.filter(loan => 
                loan.bookId === book.id && loan.status === 'active'
            );
            
            const status = activeLoans.length > 0 ? 'Emprunté' : 'Disponible';
            const statusClass = activeLoans.length > 0 ? 'status-borrowed' : 'status-available';
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${book.isbn || 'N/A'}</td>
                <td>
                    <div class="book-title-cell">
                        <strong>${book.title}</strong>
                        ${book.copies > 1 ? `<small>(${book.copies} exemplaires)</small>` : ''}
                    </div>
                </td>
                <td>${book.author}</td>
                <td>
                    <span class="category-badge">${book.category || 'Non catégorisé'}</span>
                </td>
                <td>
                    <span class="book-status ${statusClass}">${status}</span>
                    ${activeLoans.length > 0 ? 
                        `<small class="borrowed-by">Par: ${this.getBorrowerName(activeLoans[0].userId)}</small>` : 
                        ''
                    }
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon view-book" data-id="${book.id}" title="Voir détails">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-icon edit-book" data-id="${book.id}" title="Modifier">
                            <i class="fas fa-edit"></i>
                        </button>
                        ${activeLoans.length === 0 ? 
                            `<button class="btn-icon borrow-book" data-id="${book.id}" title="Emprunter">
                                <i class="fas fa-handshake"></i>
                            </button>` : 
                            `<button class="btn-icon return-book" data-id="${book.id}" title="Retour">
                                <i class="fas fa-undo"></i>
                            </button>`
                        }
                        <button class="btn-icon delete-book" data-id="${book.id}" title="Supprimer">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    static getBorrowerName(userId) {
        const users = Storage.getUsers();
        const user = users.find(u => u.id === userId);
        return user ? `${user.firstName} ${user.lastName}` : 'Utilisateur inconnu';
    }

    static renderPagination(totalItems) {
        const totalPages = Math.ceil(totalItems / this.itemsPerPage);
        const paginationContainer = document.querySelector('.pagination');
        
        if (!paginationContainer) return;

        const pageInfo = paginationContainer.querySelector('.page-info');
        const prevBtn = paginationContainer.querySelector('.page-btn:first-child');
        const nextBtn = paginationContainer.querySelector('.page-btn:last-child');

        if (pageInfo) {
            pageInfo.textContent = `Page ${this.currentPage} sur ${totalPages || 1}`;
        }

        if (prevBtn) {
            prevBtn.disabled = this.currentPage === 1;
        }

        if (nextBtn) {
            nextBtn.disabled = this.currentPage === totalPages || totalPages === 0;
        }
    }

    static setupEventListeners() {
        // Search books
        const searchInput = document.getElementById('book-search');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.currentSearch = e.target.value;
                this.currentPage = 1;
                this.loadBooksTable();
            });
        }

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.currentFilter = e.target.textContent.toLowerCase();
                this.currentPage = 1;
                
                // Update active state
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                
                this.loadBooksTable();
            });
        });

        // Pagination
        document.querySelectorAll('.page-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const isNext = e.target.closest('.page-btn').querySelector('.fa-chevron-right');
                
                if (isNext) {
                    this.currentPage++;
                } else {
                    this.currentPage--;
                }
                
                this.loadBooksTable();
            });
        });

        // Book actions (delegated)
        document.addEventListener('click', async (e) => {
            if (e.target.closest('.view-book')) {
                const bookId = parseInt(e.target.closest('.view-book').dataset.id);
                await this.viewBook(bookId);
            }
            
            if (e.target.closest('.edit-book')) {
                const bookId = parseInt(e.target.closest('.edit-book').dataset.id);
                await this.editBook(bookId);
            }
            
            if (e.target.closest('.borrow-book')) {
                const bookId = parseInt(e.target.closest('.borrow-book').dataset.id);
                await this.borrowBook(bookId);
            }
            
            if (e.target.closest('.return-book')) {
                const bookId = parseInt(e.target.closest('.return-book').dataset.id);
                await this.returnBook(bookId);
            }
            
            if (e.target.closest('.delete-book')) {
                const bookId = parseInt(e.target.closest('.delete-book').dataset.id);
                await this.deleteBook(bookId);
            }
        });

        // Save book form
        const saveBookBtn = document.getElementById('save-book');
        if (saveBookBtn) {
            saveBookBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                await this.saveBook();
            });
        }

        // Add book from main button
        const addBookMainBtn = document.getElementById('add-book-main-btn');
        if (addBookMainBtn) {
            addBookMainBtn.addEventListener('click', () => {
                this.showAddBookForm();
            });
        }
    }

    static async viewBook(bookId) {
        try {
            const book = Storage.getBookById(bookId);
            if (!book) {
                throw new Error('Livre non trouvé');
            }

            // Show book details modal
            const modalContent = `
                <div class="book-details">
                    <div class="book-header">
                        <div class="book-cover-large">
                            <i class="fas fa-book"></i>
                        </div>
                        <div class="book-info">
                            <h3>${book.title}</h3>
                            <p class="book-author">${book.author}</p>
                            <div class="book-meta">
                                <span class="meta-item">
                                    <i class="fas fa-barcode"></i>
                                    ${book.isbn || 'ISBN non disponible'}
                                </span>
                                <span class="meta-item">
                                    <i class="fas fa-tag"></i>
                                    ${book.category || 'Non catégorisé'}
                                </span>
                                <span class="meta-item">
                                    <i class="fas fa-calendar"></i>
                                    ${book.year || 'Année inconnue'}
                                </span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="book-content">
                        <div class="book-section">
                            <h4><i class="fas fa-info-circle"></i> Description</h4>
                            <p>${book.description || 'Aucune description disponible.'}</p>
                        </div>
                        
                        <div class="book-section">
                            <h4><i class="fas fa-chart-bar"></i> Statistiques</h4>
                            <div class="stats-grid">
                                <div class="stat-item">
                                    <div class="stat-value">${book.copies || 1}</div>
                                    <div class="stat-label">Exemplaires</div>
                                </div>
                                <div class="stat-item">
                                    <div class="stat-value">${book.timesBorrowed || 0}</div>
                                    <div class="stat-label">Emprunts</div>
                                </div>
                                <div class="stat-item">
                                    <div class="stat-value">${book.avgRating || 'N/A'}</div>
                                    <div class="stat-label">Note moyenne</div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="book-section">
                            <h4><i class="fas fa-history"></i> Derniers emprunts</h4>
                            ${await this.getRecentLoansHTML(bookId)}
                        </div>
                    </div>
                </div>
            `;

            UI.showCustomModal('Détails du Livre', modalContent, [
                { text: 'Fermer', class: 'btn-secondary', action: 'close' },
                { text: 'Emprunter', class: 'btn-primary', action: () => this.borrowBook(bookId) }
            ]);

        } catch (error) {
            console.error('Error viewing book:', error);
            UI.showToast('Erreur lors de l\'affichage des détails', 'error');
        }
    }

    static async getRecentLoansHTML(bookId) {
        const loans = Storage.getLoans();
        const bookLoans = loans
            .filter(loan => loan.bookId === bookId)
            .sort((a, b) => new Date(b.borrowDate) - new Date(a.borrowDate))
            .slice(0, 5);

        if (bookLoans.length === 0) {
            return '<p class="empty-state">Aucun emprunt récent</p>';
        }

        let html = '<div class="loans-list">';
        bookLoans.forEach(loan => {
            const user = Storage.getUserById(loan.userId);
            const userName = user ? `${user.firstName} ${user.lastName}` : 'Utilisateur inconnu';
            
            html += `
                <div class="loan-item">
                    <div class="loan-user">${userName}</div>
                    <div class="loan-dates">
                        <span>Emprunté: ${new Date(loan.borrowDate).toLocaleDateString()}</span>
                        ${loan.returnDate ? 
                            `<span>Retourné: ${new Date(loan.returnDate).toLocaleDateString()}</span>` :
                            `<span>À rendre: ${new Date(loan.dueDate).toLocaleDateString()}</span>`
                        }
                    </div>
                    <div class="loan-status ${loan.status}">${loan.status}</div>
                </div>
            `;
        });
        html += '</div>';
        
        return html;
    }

    static async editBook(bookId) {
        try {
            const book = Storage.getBookById(bookId);
            if (!book) {
                throw new Error('Livre non trouvé');
            }

            // Populate form
            document.getElementById('book-title').value = book.title;
            document.getElementById('book-author').value = book.author;
            document.getElementById('book-isbn').value = book.isbn || '';
            document.getElementById('book-category').value = book.category || '';
            document.getElementById('book-year').value = book.year || '';
            document.getElementById('book-copies').value = book.copies || 1;
            document.getElementById('book-description').value = book.description || '';

            // Update modal title and button
            const modalHeader = document.querySelector('#add-book-modal .modal-header h3');
            const saveButton = document.getElementById('save-book');
            
            if (modalHeader) {
                modalHeader.innerHTML = '<i class="fas fa-edit"></i> Modifier le Livre';
            }
            
            if (saveButton) {
                saveButton.textContent = 'Mettre à jour';
                saveButton.dataset.bookId = bookId;
            }

            UI.showModal('add-book-modal');

        } catch (error) {
            console.error('Error editing book:', error);
            UI.showToast('Erreur lors de l\'édition du livre', 'error');
        }
    }

    static async borrowBook(bookId) {
        try {
            const book = Storage.getBookById(bookId);
            if (!book) {
                throw new Error('Livre non trouvé');
            }

            // Check if book is available
            const loans = Storage.getLoans();
            const activeLoans = loans.filter(loan => 
                loan.bookId === bookId && loan.status === 'active'
            );

            if (activeLoans.length >= (book.copies || 1)) {
                UI.showToast('Tous les exemplaires sont déjà empruntés', 'warning');
                return;
            }

            // Show loan modal
            UI.showModal('add-loan-modal');
            
            // Pre-select the book
            const bookSelect = document.getElementById('loan-book');
            if (bookSelect) {
                bookSelect.value = bookId;
            }

            // Load members
            await Loans.loadMembersForLoan();

        } catch (error) {
            console.error('Error borrowing book:', error);
            UI.showToast('Erreur lors de l\'emprunt du livre', 'error');
        }
    }

    static async returnBook(bookId) {
        try {
            const loans = Storage.getLoans();
            const activeLoan = loans.find(loan => 
                loan.bookId === bookId && loan.status === 'active'
            );

            if (!activeLoan) {
                UI.showToast('Aucun emprunt actif pour ce livre', 'warning');
                return;
            }

            if (confirm('Confirmez-vous le retour de ce livre ?')) {
                await Loans.returnLoan(activeLoan.id);
            }

        } catch (error) {
            console.error('Error returning book:', error);
            UI.showToast('Erreur lors du retour du livre', 'error');
        }
    }

    static async deleteBook(bookId) {
        if (!confirm('Êtes-vous sûr de vouloir supprimer ce livre ? Cette action est irréversible.')) {
            return;
        }

        try {
            // Check if book has active loans
            const loans = Storage.getLoans();
            const activeLoans = loans.filter(loan => 
                loan.bookId === bookId && loan.status === 'active'
            );

            if (activeLoans.length > 0) {
                UI.showToast('Impossible de supprimer un livre avec des emprunts actifs', 'error');
                return;
            }

            // Delete book
            Storage.deleteBook(bookId);

            // Log activity
            if (window.Admin && typeof window.Admin.logActivity === 'function') {
                const book = Storage.getBookById(bookId);
                window.Admin.logActivity(`Livre supprimé: "${book?.title}"`, 'warning', 'trash');
            }

            UI.showToast('Livre supprimé avec succès', 'success');
            await this.loadBooksTable();

        } catch (error) {
            console.error('Error deleting book:', error);
            UI.showToast('Erreur lors de la suppression du livre', 'error');
        }
    }

    static async saveBook() {
        try {
            const title = document.getElementById('book-title').value;
            const author = document.getElementById('book-author').value;
            const isbn = document.getElementById('book-isbn').value;
            const category = document.getElementById('book-category').value;
            const year = document.getElementById('book-year').value;
            const copies = parseInt(document.getElementById('book-copies').value) || 1;
            const description = document.getElementById('book-description').value;

            // Validation
            if (!title || !author) {
                UI.showToast('Le titre et l\'auteur sont obligatoires', 'warning');
                return;
            }

            const bookId = document.getElementById('save-book').dataset.bookId;
            const books = Storage.getBooks();

            if (bookId) {
                // Update existing book
                const bookIndex = books.findIndex(b => b.id === parseInt(bookId));
                if (bookIndex !== -1) {
                    books[bookIndex] = {
                        ...books[bookIndex],
                        title,
                        author,
                        isbn,
                        category,
                        year: year ? parseInt(year) : null,
                        copies,
                        description,
                        updatedAt: new Date().toISOString()
                    };
                    
                    Storage.setBooks(books);
                    
                    // Log activity
                    if (window.Admin && typeof window.Admin.logActivity === 'function') {
                        window.Admin.logActivity(`Livre modifié: "${title}"`, 'info', 'edit');
                    }
                    
                    UI.showToast('Livre mis à jour avec succès', 'success');
                }
            } else {
                // Add new book
                const newBook = {
                    id: Date.now(),
                    title,
                    author,
                    isbn,
                    category,
                    year: year ? parseInt(year) : null,
                    copies,
                    description,
                    timesBorrowed: 0,
                    avgRating: 0,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };

                Storage.setBooks([...books, newBook]);
                
                // Log activity
                if (window.Admin && typeof window.Admin.logActivity === 'function') {
                    window.Admin.logActivity(`Nouveau livre ajouté: "${title}"`, 'success', 'plus');
                }
                
                UI.showToast('Livre ajouté avec succès', 'success');
            }

            // Close modal and refresh
            UI.hideModal('add-book-modal');
            await this.loadBooksTable();

            // Reset form
            document.getElementById('add-book-form').reset();
            document.getElementById('save-book').removeAttribute('data-book-id');

        } catch (error) {
            console.error('Error saving book:', error);
            UI.showToast('Erreur lors de l\'enregistrement du livre', 'error');
        }
    }

    static showAddBookForm() {
        // Reset form
        document.getElementById('add-book-form').reset();
        document.getElementById('save-book').removeAttribute('data-book-id');
        
        // Update modal title
        const modalHeader = document.querySelector('#add-book-modal .modal-header h3');
        if (modalHeader) {
            modalHeader.innerHTML = '<i class="fas fa-plus"></i> Ajouter un Livre';
        }
        
        // Update button text
        const saveButton = document.getElementById('save-book');
        if (saveButton) {
            saveButton.textContent = 'Enregistrer';
        }
        
        UI.showModal('add-book-modal');
    }

    static async loadRecentBooks() {
        const books = Storage.getBooks();
        const recentBooks = books.slice(-5).reverse();
        const container = document.getElementById('recent-books');
        
        if (!container) return;

        if (recentBooks.length === 0) {
            container.innerHTML = '<p class="empty-state">Aucun livre disponible</p>';
            return;
        }

        container.innerHTML = '';
        recentBooks.forEach(book => {
            const bookItem = document.createElement('div');
            bookItem.className = 'book-item';
            bookItem.innerHTML = `
                <div class="book-cover">
                    <i class="fas fa-book"></i>
                </div>
                <div class="book-info">
                    <div class="book-title">${book.title}</div>
                    <div class="book-author">${book.author}</div>
                </div>
                <div class="book-status status-available">Disponible</div>
            `;
            container.appendChild(bookItem);
        });
    }

    static async searchBooks(query, returnResults = false) {
        this.currentSearch = query;
        this.currentPage = 1;
        
        if (!returnResults) {
            await this.loadBooksTable();
            return;
        }

        const books = Storage.getBooks();
        const results = books.filter(book =>
            book.title.toLowerCase().includes(query.toLowerCase()) ||
            book.author.toLowerCase().includes(query.toLowerCase()) ||
            book.isbn?.toLowerCase().includes(query.toLowerCase())
        );

        return results;
    }

    static async filterBooks(filter) {
        this.currentFilter = filter;
        this.currentPage = 1;
        await this.loadBooksTable();
    }

    static async getBookStats() {
        const books = Storage.getBooks();
        const loans = Storage.getLoans();

        const totalBooks = books.length;
        const availableBooks = books.filter(book => {
            const activeLoans = loans.filter(loan => 
                loan.bookId === book.id && loan.status === 'active'
            );
            return activeLoans.length === 0;
        }).length;

        const categories = [...new Set(books.map(book => book.category).filter(Boolean))];
        const mostBorrowed = books
            .map(book => ({
                ...book,
                timesBorrowed: loans.filter(loan => loan.bookId === book.id).length
            }))
            .sort((a, b) => b.timesBorrowed - a.timesBorrowed)
            .slice(0, 5);

        return {
            totalBooks,
            availableBooks,
            totalCategories: categories.length,
            mostBorrowed
        };
    }
}

// Initialize books module when on books page
if (document.getElementById('books-table')) {
    document.addEventListener('DOMContentLoaded', () => {
        Books.init();
    });
}