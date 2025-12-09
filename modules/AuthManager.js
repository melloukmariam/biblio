import User from './User.js';

export default class AuthManager {
    constructor() {
        this.currentUser = null;
        this.users = new Map();
        this.sessionTimeout = 30 * 60 * 1000; // 30 minutes
        this.sessionTimer = null;
        this.chargerUtilisateurs();
        this.creerAdminParDefaut();
        this.restaurerSession();
    }

    creerAdminParDefaut() {
        if (this.users.size === 0) {
            const admin = new User(1, 'Admin', 'admin@biblio.com', 'admin123', 'admin');
            this.users.set(admin.id, admin);
            this.sauvegarderUtilisateurs();
        }
    }

    inscrire(nom, email, password) {
        // Validation
        if (!nom || !email || !password) {
            return { success: false, message: 'Tous les champs sont obligatoires' };
        }
        
        if (password.length < 6) {
            return { success: false, message: 'Le mot de passe doit contenir au moins 6 caractères' };
        }
        
        // Vérifier si email existe déjà
        const existingUser = Array.from(this.users.values()).find(
            user => user.email.toLowerCase() === email.toLowerCase()
        );
        
        if (existingUser) {
            return { success: false, message: 'Cet email est déjà utilisé' };
        }

        const newId = this.users.size + 1;
        const user = new User(newId, nom, email, password);
        
        this.users.set(user.id, user);
        this.sauvegarderUtilisateurs();
        
        return { 
            success: true, 
            message: 'Inscription réussie !',
            user: user 
        };
    }

    connecter(email, password) {
        const user = Array.from(this.users.values()).find(
            user => user.email.toLowerCase() === email.toLowerCase()
        );

        if (!user) {
            return { success: false, message: 'Email incorrect' };
        }

        if (user.password !== password) {
            return { success: false, message: 'Mot de passe incorrect' };
        }

        this.currentUser = user;
        this.sauvegarderSession();
        this.demarrerTimerSession();
        
        return { 
            success: true, 
            message: 'Connexion réussie !', 
            user: user 
        };
    }

    deconnecter() {
        this.arreterTimerSession();
        this.currentUser = null;
        localStorage.removeItem('currentSession');
        return { success: true, message: 'Déconnexion réussie' };
    }

    estConnecte() {
        if (this.currentUser) return true;
        return this.restaurerSession();
    }

    estAdmin() {
        return this.currentUser?.role === 'admin';
    }

    // NOUVEAU : Gestion de session
    sauvegarderSession() {
        if (this.currentUser) {
            const sessionData = {
                userId: this.currentUser.id,
                timestamp: new Date().getTime()
            };
            localStorage.setItem('currentSession', JSON.stringify(sessionData));
            localStorage.setItem('currentUser', JSON.stringify(this.currentUser.toJSON()));
        }
    }

    restaurerSession() {
        const sessionData = JSON.parse(localStorage.getItem('currentSession'));
        
        if (sessionData) {
            const sessionAge = new Date().getTime() - sessionData.timestamp;
            
            if (sessionAge < this.sessionTimeout) {
                const user = this.users.get(sessionData.userId);
                if (user) {
                    this.currentUser = user;
                    this.demarrerTimerSession();
                    return true;
                }
            } else {
                localStorage.removeItem('currentSession');
            }
        }
        return false;
    }

    demarrerTimerSession() {
        this.arreterTimerSession();
        this.sessionTimer = setTimeout(() => {
            this.deconnecter();
            if (window.confirm('Session expirée. Reconnecter ?')) {
                window.location.href = 'login.html';
            }
        }, this.sessionTimeout);
    }

    arreterTimerSession() {
        if (this.sessionTimer) {
            clearTimeout(this.sessionTimer);
            this.sessionTimer = null;
        }
    }

    chargerUtilisateurs() {
        const usersData = JSON.parse(localStorage.getItem('bibliotheque_users'));
        if (usersData) {
            usersData.forEach(userData => {
                const user = User.fromJSON(userData);
                this.users.set(user.id, user);
            });
        }
    }

    sauvegarderUtilisateurs() {
        const usersData = Array.from(this.users.values());
        localStorage.setItem('bibliotheque_users', JSON.stringify(data));
    }
}