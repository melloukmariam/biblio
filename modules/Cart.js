class Cart {
    constructor() {
        this.items = []; // [{book, quantity, loanDuration}]
        this.maxItems = 5; // Nombre maximum de livres dans le panier
    }

    addBook(book, loanDuration = 14) { // Durée par défaut: 14 jours
        if (this.items.length >= this.maxItems) {
            return { success: false, message: "Panier plein (max 5 livres)" };
        }

        // Vérifier si le livre est déjà dans le panier
        const existingItem = this.items.find(item => item.book.isbn === book.isbn);
        if (existingItem) {
            return { success: false, message: "Livre déjà dans le panier" };
        }

        // Vérifier la disponibilité
        if (!book.isAvailable()) {
            return { success: false, message: "Livre indisponible" };
        }

        this.items.push({
            book: book,
            quantity: 1,
            loanDuration: loanDuration,
            addedDate: new Date()
        });

        return { success: true, message: "Livre ajouté au panier" };
    }

    removeBook(isbn) {
        const initialLength = this.items.length;
        this.items = this.items.filter(item => item.book.isbn !== isbn);
        return initialLength !== this.items.length;
    }

    updateLoanDuration(isbn, days) {
        const item = this.items.find(item => item.book.isbn === isbn);
        if (item && days > 0 && days <= 30) { // Maximum 30 jours
            item.loanDuration = days;
            return true;
        }
        return false;
    }

    getTotalItems() {
        return this.items.length;
    }

    getTotalLoanDays() {
        return this.items.reduce((total, item) => total + item.loanDuration, 0);
    }

    clear() {
        this.items = [];
    }

    checkout(user) {
        if (this.items.length === 0) {
            return { success: false, message: "Panier vide" };
        }

        const loans = this.items.map(item => ({
            book: item.book,
            user: user,
            loanDuration: item.loanDuration,
            checkoutDate: new Date()
        }));

        this.clear();
        return { 
            success: true, 
            message: `Emprunt de ${loans.length} livre(s) confirmé`,
            loans: loans 
        };
    }

    getCartSummary() {
        return {
            totalItems: this.getTotalItems(),
            totalLoanDays: this.getTotalLoanDays(),
            items: this.items.map(item => ({
                title: item.book.title,
                isbn: item.book.isbn,
                loanDuration: item.loanDuration,
                available: item.book.isAvailable()
            }))
        };
    }
}

class CartUI {
    static displayCart(cart, containerId = 'cart-container') {
        const container = document.getElementById(containerId);
        if (!container) return;

        const summary = cart.getCartSummary();
        
        container.innerHTML = `
            <h3>Votre Panier d'Emprunt (${summary.totalItems} livre(s))</h3>
            ${summary.totalItems === 0 ? 
                '<p>Votre panier est vide</p>' : 
                this.renderCartItems(summary.items)}
            ${summary.totalItems > 0 ? 
                `<p><strong>Durée totale d'emprunt:</strong> ${summary.totalLoanDays} jours</p>
                 <button onclick="CartUI.checkout()">Confirmer l'emprunt</button>
                 <button onclick="CartUI.clearCart()" class="secondary">Vider le panier</button>` : 
                ''}
        `;
    }

    static renderCartItems(items) {
        let html = '<div class="cart-items">';
        items.forEach(item => {
            html += `
                <div class="cart-item">
                    <h4>${item.title}</h4>
                    <p>ISBN: ${item.isbn}</p>
                    <div class="loan-duration">
                        <label>Durée (jours): </label>
                        <input type="number" 
                               value="${item.loanDuration}" 
                               min="1" max="30"
                               onchange="CartUI.updateDuration('${item.isbn}', this.value)"
                               style="width: 60px;">
                    </div>
                    <button onclick="CartUI.removeFromCart('${item.isbn}')" class="remove-btn">
                        Retirer
                    </button>
                </div>
            `;
        });
        html += '</div>';
        return html;
    }

    static updateDuration(isbn, days) {
        const daysInt = parseInt(days);
        if (daysInt >= 1 && daysInt <= 30) {
            // Appeler cart.updateLoanDuration(isbn, daysInt)
            console.log(`Mise à jour durée pour ${isbn}: ${daysInt} jours`);
        }
    }

    static removeFromCart(isbn) {
        // Appeler cart.removeBook(isbn)
        console.log(`Retrait du livre ${isbn} du panier`);
        alert(`Livre retiré du panier`);
    }

    static checkout() {
        // Appeler cart.checkout(currentUser)
        alert("Emprunt confirmé! Récupérez vos livres à l'accueil.");
        // Réinitialiser l'affichage
        const container = document.getElementById('cart-container');
        if (container) {
            container.innerHTML = '<h3>Votre Panier d\'Emprunt</h3><p>Votre panier est vide</p>';
        }
    }

    static clearCart() {
        // Appeler cart.clear()
        alert("Panier vidé");
        this.displayCart(new Cart(), 'cart-container');
    }
}

// Exemple d'utilisation
// const cart = new Cart();
// CartUI.displayCart(cart);