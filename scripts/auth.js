import AuthManager from '../modules/AuthManager.js';

class AuthApp {
    constructor() {
        this.auth = new AuthManager();
        this.initialiser();
    }

    initialiser() {
        // Rediriger si déjà connecté
        if (this.auth.estConnecte()) {
            window.location.href = 'index.html';
        }

        this.initialiserEvenements();
    }

    initialiserEvenements() {
        // Connexion
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.connecter();
            });
        }

        // Inscription
        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.inscrire();
            });
        }
    }

    connecter() {
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        const result = this.auth.connecter(email, password);
        
        if (result.success) {
            this.afficherMessage('Connexion réussie !', 'success');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        } else {
            this.afficherMessage(result.message, 'error');
        }
    }

    inscrire() {
        const nom = document.getElementById('nom').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword')?.value;

        // Validation
        if (password.length < 6) {
            this.afficherMessage('Le mot de passe doit faire au moins 6 caractères', 'error');
            return;
        }

        if (confirmPassword && password !== confirmPassword) {
            this.afficherMessage('Les mots de passe ne correspondent pas', 'error');
            return;
        }

        const result = this.auth.inscrire(nom, email, password);
        
        if (result.success) {
            this.afficherMessage('Inscription réussie !', 'success');
            // Connecter automatiquement
            this.auth.connecter(email, password);
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        } else {
            this.afficherMessage(result.message, 'error');
        }
    }

    afficherMessage(message, type) {
        // Supprimer les anciens messages
        const oldMessages = document.querySelectorAll('.message');
        oldMessages.forEach(msg => msg.remove());

        // Créer le nouveau message
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.textContent = message;
        messageDiv.style.cssText = `
            padding: 10px;
            margin: 10px 0;
            border-radius: 5px;
            color: white;
            text-align: center;
            background: ${type === 'success' ? '#27ae60' : '#e74c3c'};
        `;

        // Ajouter au formulaire
        const form = document.querySelector('form');
        form.parentNode.insertBefore(messageDiv, form);
        
        // Supprimer après 3 secondes
        setTimeout(() => {
            messageDiv.remove();
        }, 3000);
    }
}

// Initialiser
new AuthApp();