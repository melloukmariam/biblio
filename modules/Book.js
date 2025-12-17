class Book {
    constructor(title, author, isbn, totalCopies = 1) {
        this.title = title;
        this.author = author;
        this.isbn = isbn;
        this.totalCopies = totalCopies;
        this.availableCopies = totalCopies;
    }

    borrow() {
        if (this.availableCopies > 0) {
            this.availableCopies--;
            return true;
        }
        return false;
    }

    returnBook() {
        if (this.availableCopies < this.totalCopies) {
            this.availableCopies++;
            return true;
        }
        return false;
    }

    isAvailable() {
        return this.availableCopies > 0;
    }

    getStatus() {
        return {
            title: this.title,
            author: this.author,
            isbn: this.isbn,
            totalCopies: this.totalCopies,
            availableCopies: this.availableCopies,
            available: this.isAvailable()
        };
    }
}

// Interface d'affichage pour les livres
class BookUI {
    static displayBooks(books, containerId = 'books-container') {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = '';
        
        books.forEach(book => {
            const bookDiv = document.createElement('div');
            bookDiv.className = 'book-card';
            bookDiv.innerHTML = `
                <h3>${book.title}</h3>
                <p><strong>Auteur:</strong> ${book.author}</p>
                <p><strong>ISBN:</strong> ${book.isbn}</p>
                <p><strong>Disponible:</strong> ${book.availableCopies}/${book.totalCopies} exemplaires</p>
                <button onclick="BookUI.borrowBook('${book.isbn}')" 
                        ${!book.isAvailable() ? 'disabled' : ''}>
                    ${book.isAvailable() ? 'Emprunter' : 'Indisponible'}
                </button>
            `;
            container.appendChild(bookDiv);
        });
    }

    static borrowBook(isbn) {
        // Cette fonction sera connectée à Cart.js
        console.log(`Livre ISBN ${isbn} ajouté au panier`);
        alert(`Livre ${isbn} ajouté à votre panier d'emprunt!`);
        // Ici, vous appelleriez Cart.addBook(isbn)
    }

    static createBookForm(containerId = 'add-book-form') {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = `
            <h3>Ajouter un nouveau livre</h3>
            <div>
                <input type="text" id="book-title" placeholder="Titre du livre" required>
            </div>
            <div>
                <input type="text" id="book-author" placeholder="Auteur" required>
            </div>
            <div>
                <input type="text" id="book-isbn" placeholder="ISBN" required>
            </div>
            <div>
                <input type="number" id="book-copies" placeholder="Nombre d'exemplaires" value="1" min="1">
            </div>
            <button onclick="BookUI.submitNewBook()">Ajouter le livre</button>
        `;
    }

    static submitNewBook() {
        const title = document.getElementById('book-title').value;
        const author = document.getElementById('book-author').value;
        const isbn = document.getElementById('book-isbn').value;
        const copies = parseInt(document.getElementById('book-copies').value) || 1;

        if (title && author && isbn) {
            const newBook = new Book(title, author, isbn, copies);
            // Ici, vous ajouteriez le livre à Library
            console.log('Nouveau livre créé:', newBook);
            alert(`Livre "${title}" ajouté avec succès!`);
            
            // Réinitialiser le formulaire
            document.getElementById('book-title').value = '';
            document.getElementById('book-author').value = '';
            document.getElementById('book-isbn').value = '';
            document.getElementById('book-copies').value = '1';
        } else {
            alert('Veuillez remplir tous les champs obligatoires');
        }
    }
}

// Exemple de données de test
const sampleBooks = [
    new Book("Le Petit Prince", "Antoine de Saint-Exupéry", "978-2070612758", 5),
    new Book("1984", "George Orwell", "978-2070368227", 3),
    new Book("Harry Potter à l'école des sorciers", "J.K. Rowling", "978-2070584628", 4),
    new Book("L'Étranger", "Albert Camus", "978-2070360023", 2)
];

// Pour tester l'affichage
// BookUI.displayBooks(sampleBooks.map(b => b.getStatus()));
// BookUI.createBookForm();