// scripts/storage.js - Module de gestion du LocalStorage
class Storage {
    // Users management
    static getUsers() {
        try {
            const users = localStorage.getItem('emsi_library_users');
            return users ? JSON.parse(users) : [];
        } catch (error) {
            console.error('Error getting users:', error);
            return [];
        }
    }

    static setUsers(users) {
        try {
            localStorage.setItem('emsi_library_users', JSON.stringify(users));
            return true;
        } catch (error) {
            console.error('Error setting users:', error);
            return false;
        }
    }

    static getUserById(id) {
        const users = this.getUsers();
        return users.find(user => user.id === id);
    }

    static getUserByEmail(email) {
        const users = this.getUsers();
        return users.find(user => user.email === email);
    }

    static addUser(user) {
        const users = this.getUsers();
        users.push(user);
        return this.setUsers(users);
    }

    static updateUser(id, updates) {
        const users = this.getUsers();
        const index = users.findIndex(user => user.id === id);
        if (index !== -1) {
            users[index] = { ...users[index], ...updates, updatedAt: new Date().toISOString() };
            return this.setUsers(users);
        }
        return false;
    }

    static deleteUser(id) {
        const users = this.getUsers();
        const updatedUsers = users.filter(user => user.id !== id);
        return this.setUsers(updatedUsers);
    }

    // Books management
    static getBooks() {
        try {
            const books = localStorage.getItem('emsi_library_books');
            return books ? JSON.parse(books) : [];
        } catch (error) {
            console.error('Error getting books:', error);
            return [];
        }
    }

    static setBooks(books) {
        try {
            localStorage.setItem('emsi_library_books', JSON.stringify(books));
            return true;
        } catch (error) {
            console.error('Error setting books:', error);
            return false;
        }
    }

    static getBookById(id) {
        const books = this.getBooks();
        return books.find(book => book.id === id);
    }

    static getAvailableBooks() {
        const books = this.getBooks();
        return books.filter(book => (book.copies || 0) > 0);
    }

    static addBook(book) {
        const books = this.getBooks();
        books.push(book);
        return this.setBooks(books);
    }

    static updateBook(id, updates) {
        const books = this.getBooks();
        const index = books.findIndex(book => book.id === id);
        if (index !== -1) {
            books[index] = { ...books[index], ...updates, updatedAt: new Date().toISOString() };
            return this.setBooks(books);
        }
        return false;
    }

    static deleteBook(id) {
        const books = this.getBooks();
        const updatedBooks = books.filter(book => book.id !== id);
        return this.setBooks(updatedBooks);
    }

    static searchBooks(searchTerm) {
        const books = this.getBooks();
        const term = searchTerm.toLowerCase();
        return books.filter(book => 
            (book.title && book.title.toLowerCase().includes(term)) ||
            (book.author && book.author.toLowerCase().includes(term)) ||
            (book.category && book.category.toLowerCase().includes(term)) ||
            (book.description && book.description.toLowerCase().includes(term))
        );
    }

    // Loans management
    static getLoans() {
        try {
            const loans = localStorage.getItem('emsi_library_loans');
            return loans ? JSON.parse(loans) : [];
        } catch (error) {
            console.error('Error getting loans:', error);
            return [];
        }
    }

    static setLoans(loans) {
        try {
            localStorage.setItem('emsi_library_loans', JSON.stringify(loans));
            return true;
        } catch (error) {
            console.error('Error setting loans:', error);
            return false;
        }
    }

    static getLoanById(id) {
        const loans = this.getLoans();
        return loans.find(loan => loan.id === id);
    }

    static getLoansByUserId(userId) {
        const loans = this.getLoans();
        return loans.filter(loan => loan.userId === userId);
    }

    static getActiveLoans() {
        const loans = this.getLoans();
        return loans.filter(loan => loan.status === 'active');
    }

    static getOverdueLoans() {
        const loans = this.getLoans();
        const now = new Date();
        return loans.filter(loan => 
            loan.status === 'active' && 
            loan.dueDate && 
            new Date(loan.dueDate) < now
        );
    }

    static addLoan(loan) {
        const loans = this.getLoans();
        loans.push(loan);
        return this.setLoans(loans);
    }

    static updateLoan(id, updates) {
        const loans = this.getLoans();
        const index = loans.findIndex(loan => loan.id === id);
        if (index !== -1) {
            loans[index] = { ...loans[index], ...updates, updatedAt: new Date().toISOString() };
            return this.setLoans(loans);
        }
        return false;
    }

    static deleteLoan(id) {
        const loans = this.getLoans();
        const updatedLoans = loans.filter(loan => loan.id !== id);
        return this.setLoans(updatedLoans);
    }

    // Notifications
    static getNotifications() {
        try {
            const notifications = localStorage.getItem('emsi_library_notifications');
            return notifications ? JSON.parse(notifications) : [];
        } catch (error) {
            console.error('Error getting notifications:', error);
            return [];
        }
    }

    static setNotifications(notifications) {
        try {
            localStorage.setItem('emsi_library_notifications', JSON.stringify(notifications));
            return true;
        } catch (error) {
            console.error('Error setting notifications:', error);
            return false;
        }
    }

    static addNotification(notification) {
        const notifications = this.getNotifications();
        notifications.push(notification);
        return this.setNotifications(notifications);
    }

    static getUnreadNotifications() {
        const notifications = this.getNotifications();
        return notifications.filter(notif => !notif.read);
    }

    static markNotificationAsRead(id) {
        const notifications = this.getNotifications();
        const index = notifications.findIndex(notif => notif.id === id);
        if (index !== -1) {
            notifications[index].read = true;
            notifications[index].readAt = new Date().toISOString();
            return this.setNotifications(notifications);
        }
        return false;
    }

    // Current user session
    static getCurrentUser() {
        try {
            const user = localStorage.getItem('emsi_library_current_user');
            return user ? JSON.parse(user) : null;
        } catch (error) {
            console.error('Error getting current user:', error);
            return null;
        }
    }

    static setCurrentUser(user) {
        try {
            localStorage.setItem('emsi_library_current_user', JSON.stringify(user));
            
            // Also update last activity
            if (user) {
                this.setLastActivity();
            }
            
            return true;
        } catch (error) {
            console.error('Error setting current user:', error);
            return false;
        }
    }

    static clearCurrentUser() {
        localStorage.removeItem('emsi_library_current_user');
    }

    static isUserLoggedIn() {
        return this.getCurrentUser() !== null;
    }

    // Favorites management
    static getFavorites(userId = null) {
        try {
            const favorites = localStorage.getItem('emsi_library_favorites');
            const allFavorites = favorites ? JSON.parse(favorites) : [];
            
            if (userId) {
                return allFavorites.filter(fav => fav.userId === userId);
            }
            return allFavorites;
        } catch (error) {
            console.error('Error getting favorites:', error);
            return [];
        }
    }

    static addFavorite(userId, bookId) {
        try {
            const favorites = this.getFavorites();
            const exists = favorites.some(fav => fav.userId === userId && fav.bookId === bookId);
            
            if (!exists) {
                favorites.push({
                    id: Date.now(),
                    userId,
                    bookId,
                    addedAt: new Date().toISOString()
                });
                return this.setFavorites(favorites);
            }
            return false;
        } catch (error) {
            console.error('Error adding favorite:', error);
            return false;
        }
    }

    static removeFavorite(userId, bookId) {
        try {
            const favorites = this.getFavorites();
            const updatedFavorites = favorites.filter(fav => !(fav.userId === userId && fav.bookId === bookId));
            return this.setFavorites(updatedFavorites);
        } catch (error) {
            console.error('Error removing favorite:', error);
            return false;
        }
    }

    static setFavorites(favorites) {
        try {
            localStorage.setItem('emsi_library_favorites', JSON.stringify(favorites));
            return true;
        } catch (error) {
            console.error('Error setting favorites:', error);
            return false;
        }
    }

    static isBookFavorite(userId, bookId) {
        const favorites = this.getFavorites();
        return favorites.some(fav => fav.userId === userId && fav.bookId === bookId);
    }

    // Settings
    static getSettings() {
        try {
            const settings = localStorage.getItem('emsi_library_settings');
            return settings ? JSON.parse(settings) : {
                theme: 'light',
                language: 'fr',
                notifications: true,
                itemsPerPage: 10,
                emailNotifications: true
            };
        } catch (error) {
            console.error('Error getting settings:', error);
            return {
                theme: 'light',
                language: 'fr',
                notifications: true,
                itemsPerPage: 10,
                emailNotifications: true
            };
        }
    }

    static setSettings(settings) {
        try {
            localStorage.setItem('emsi_library_settings', JSON.stringify(settings));
            return true;
        } catch (error) {
            console.error('Error setting settings:', error);
            return false;
        }
    }

    static updateSettings(updates) {
        const currentSettings = this.getSettings();
        const updatedSettings = { ...currentSettings, ...updates };
        return this.setSettings(updatedSettings);
    }

    // Activities log
    static getActivities() {
        try {
            const activities = localStorage.getItem('emsi_library_activities');
            return activities ? JSON.parse(activities) : [];
        } catch (error) {
            console.error('Error getting activities:', error);
            return [];
        }
    }

    static setActivities(activities) {
        try {
            localStorage.setItem('emsi_library_activities', JSON.stringify(activities));
            return true;
        } catch (error) {
            console.error('Error setting activities:', error);
            return false;
        }
    }

    static logActivity(activity) {
        const activities = this.getActivities();
        activities.push({
            ...activity,
            id: Date.now(),
            timestamp: new Date().toISOString()
        });
        
        // Garder seulement les 100 dernières activités
        if (activities.length > 100) {
            activities.splice(0, activities.length - 100);
        }
        
        return this.setActivities(activities);
    }

    // Admin logs
    static getAdminLogs() {
        try {
            const logs = localStorage.getItem('emsi_library_admin_logs');
            return logs ? JSON.parse(logs) : [];
        } catch (error) {
            console.error('Error getting admin logs:', error);
            return [];
        }
    }

    static setAdminLogs(logs) {
        try {
            localStorage.setItem('emsi_library_admin_logs', JSON.stringify(logs));
            return true;
        } catch (error) {
            console.error('Error setting admin logs:', error);
            return false;
        }
    }

    // Statistics
    static getStatistics() {
        try {
            const stats = localStorage.getItem('emsi_library_statistics');
            return stats ? JSON.parse(stats) : {
                totalBooks: 0,
                totalLoans: 0,
                totalUsers: 0,
                activeLoans: 0,
                overdueLoans: 0,
                favoritesCount: 0,
                monthlyLoans: 0,
                yearlyLoans: 0
            };
        } catch (error) {
            console.error('Error getting statistics:', error);
            return {
                totalBooks: 0,
                totalLoans: 0,
                totalUsers: 0,
                activeLoans: 0,
                overdueLoans: 0,
                favoritesCount: 0,
                monthlyLoans: 0,
                yearlyLoans: 0
            };
        }
    }

    static setStatistics(stats) {
        try {
            localStorage.setItem('emsi_library_statistics', JSON.stringify(stats));
            return true;
        } catch (error) {
            console.error('Error setting statistics:', error);
            return false;
        }
    }

    static updateStatistics() {
        const books = this.getBooks();
        const users = this.getUsers();
        const loans = this.getLoans();
        const favorites = this.getFavorites();
        
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        
        const monthlyLoans = loans.filter(loan => {
            const loanDate = new Date(loan.borrowDate || loan.createdAt);
            return loanDate.getMonth() === currentMonth && 
                   loanDate.getFullYear() === currentYear;
        }).length;
        
        const yearlyLoans = loans.filter(loan => {
            const loanDate = new Date(loan.borrowDate || loan.createdAt);
            return loanDate.getFullYear() === currentYear;
        }).length;
        
        const stats = {
            totalBooks: books.length,
            totalLoans: loans.length,
            totalUsers: users.filter(u => u.role !== 'admin').length,
            activeLoans: loans.filter(l => l.status === 'active').length,
            overdueLoans: loans.filter(l => 
                l.status === 'active' && 
                l.dueDate && 
                new Date(l.dueDate) < now
            ).length,
            favoritesCount: favorites.length,
            monthlyLoans: monthlyLoans,
            yearlyLoans: yearlyLoans,
            lastUpdated: new Date().toISOString()
        };
        
        return this.setStatistics(stats);
    }

    // Session management
    static setLastActivity() {
        try {
            localStorage.setItem('emsi_library_last_activity', new Date().toISOString());
            return true;
        } catch (error) {
            console.error('Error setting last activity:', error);
            return false;
        }
    }

    static getLastActivity() {
        try {
            return localStorage.getItem('emsi_library_last_activity');
        } catch (error) {
            console.error('Error getting last activity:', error);
            return null;
        }
    }

    // Check session timeout (30 minutes)
    static isSessionValid() {
        const lastActivity = this.getLastActivity();
        if (!lastActivity) return false;

        const lastActivityDate = new Date(lastActivity);
        const now = new Date();
        const diffInMinutes = (now - lastActivityDate) / (1000 * 60);

        return diffInMinutes < 30; // 30 minutes timeout
    }

    // Data export/import
    static exportData() {
        const data = {
            users: this.getUsers(),
            books: this.getBooks(),
            loans: this.getLoans(),
            favorites: this.getFavorites(),
            notifications: this.getNotifications(),
            activities: this.getActivities(),
            settings: this.getSettings(),
            statistics: this.getStatistics(),
            timestamp: new Date().toISOString(),
            version: '1.0.0'
        };

        return JSON.stringify(data, null, 2);
    }

    static importData(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            
            if (data.users) this.setUsers(data.users);
            if (data.books) this.setBooks(data.books);
            if (data.loans) this.setLoans(data.loans);
            if (data.favorites) this.setFavorites(data.favorites);
            if (data.notifications) this.setNotifications(data.notifications);
            if (data.activities) this.setActivities(data.activities);
            if (data.settings) this.setSettings(data.settings);
            if (data.statistics) this.setStatistics(data.statistics);
            
            this.logActivity({
                type: 'system',
                action: 'import_data',
                details: 'Données importées depuis un fichier'
            });
            
            return {
                success: true,
                message: 'Données importées avec succès'
            };
        } catch (error) {
            console.error('Error importing data:', error);
            return {
                success: false,
                message: 'Erreur lors de l\'importation des données'
            };
        }
    }

    // Clear all data (for testing/reset)
    static clearAllData() {
        try {
            const keys = [
                'emsi_library_users',
                'emsi_library_books',
                'emsi_library_loans',
                'emsi_library_favorites',
                'emsi_library_notifications',
                'emsi_library_current_user',
                'emsi_library_settings',
                'emsi_library_activities',
                'emsi_library_admin_logs',
                'emsi_library_statistics',
                'emsi_library_last_activity'
            ];

            keys.forEach(key => localStorage.removeItem(key));
            
            return {
                success: true,
                message: 'Toutes les données ont été supprimées'
            };
        } catch (error) {
            console.error('Error clearing data:', error);
            return {
                success: false,
                message: 'Erreur lors de la suppression des données'
            };
        }
    }

    // Initialize sample data (for demo/testing)
    static initializeSampleData() {
        // Check if data already exists
        if (this.getBooks().length > 0 || this.getUsers().length > 0) {
            console.log('Data already exists, skipping initialization');
            return {
                success: false,
                message: 'Des données existent déjà'
            };
        }

        try {
            // Sample admin user
            const adminUser = {
                id: 1,
                firstName: 'Admin',
                lastName: 'System',
                email: 'admin@emsi.ma',
                password: 'admin123',
                role: 'admin',
                status: 'active',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            // Sample books
            const sampleBooks = [
                {
                    id: 1,
                    title: "L'Alchimiste",
                    author: "Paulo Coelho",
                    category: "Fiction",
                    isbn: "978-3-16-148410-0",
                    year: 1988,
                    copies: 5,
                    description: "Un roman philosophique sur la poursuite de ses rêves.",
                    timesBorrowed: 12,
                    avgRating: 4.8,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: 2,
                    title: "Clean Code",
                    author: "Robert C. Martin",
                    category: "Technologie",
                    isbn: "978-0-13-235088-4",
                    year: 2008,
                    copies: 3,
                    description: "Un manuel de bonnes pratiques pour le développement logiciel.",
                    timesBorrowed: 8,
                    avgRating: 4.5,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: 3,
                    title: "Le Petit Prince",
                    author: "Antoine de Saint-Exupéry",
                    category: "Fiction",
                    isbn: "978-2-07-036002-4",
                    year: 1943,
                    copies: 4,
                    description: "Un conte poétique et philosophique pour tous les âges.",
                    timesBorrowed: 15,
                    avgRating: 4.7,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: 4,
                    title: "Sapiens: Une brève histoire de l'humanité",
                    author: "Yuval Noah Harari",
                    category: "Histoire",
                    isbn: "978-2-226-25957-0",
                    year: 2011,
                    copies: 3,
                    description: "L'histoire de l'humanité de l'âge de pierre à l'ère numérique.",
                    timesBorrowed: 6,
                    avgRating: 4.6,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: 5,
                    title: "Les Misérables",
                    author: "Victor Hugo",
                    category: "Classique",
                    isbn: "978-2-07-040922-8",
                    year: 1862,
                    copies: 2,
                    description: "Un roman historique français du XIXe siècle.",
                    timesBorrowed: 9,
                    avgRating: 4.9,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: 6,
                    title: "Le Seigneur des Anneaux",
                    author: "J.R.R. Tolkien",
                    category: "Fantasy",
                    isbn: "978-2-266-10657-0",
                    year: 1954,
                    copies: 3,
                    description: "Une épopée fantastique en Terre du Milieu.",
                    timesBorrowed: 7,
                    avgRating: 4.8,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                }
            ];

            // Sample regular users
            const sampleUsers = [
                adminUser,
                {
                    id: 2,
                    firstName: 'Fatima',
                    lastName: 'Alaoui',
                    email: 'fatima@emsi.ma',
                    password: 'password123',
                    role: 'student',
                    status: 'active',
                    favorites: [1, 3],
                    stats: {
                        booksBorrowed: 3,
                        readingDays: 12,
                        avgRating: 4.5
                    },
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    newsletter: true
                },
                {
                    id: 3,
                    firstName: 'Mehdi',
                    lastName: 'Benali',
                    email: 'mehdi@emsi.ma',
                    password: 'password123',
                    role: 'student',
                    status: 'active',
                    favorites: [2, 4],
                    stats: {
                        booksBorrowed: 2,
                        readingDays: 8,
                        avgRating: 4.2
                    },
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    newsletter: false
                }
            ];

            // Save all data
            this.setBooks(sampleBooks);
            this.setUsers(sampleUsers);

            // Update statistics
            this.updateStatistics();

            this.logActivity({
                type: 'system',
                action: 'initialize_sample_data',
                details: 'Données de démo initialisées'
            });

            console.log('Sample data initialized successfully');

            return {
                success: true,
                message: 'Données de démo initialisées avec succès',
                adminCredentials: {
                    email: 'admin@emsi.ma',
                    password: 'admin123'
                }
            };

        } catch (error) {
            console.error('Error initializing sample data:', error);
            return {
                success: false,
                message: 'Erreur lors de l\'initialisation des données de démo'
            };
        }
    }

    // Get storage usage
    static getStorageUsage() {
        try {
            let totalBytes = 0;
            
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                const value = localStorage.getItem(key);
                totalBytes += key.length + (value ? value.length : 0);
            }
            
            const totalMB = totalBytes / (1024 * 1024);
            const percentage = (totalMB / 5) * 100; // Assuming 5MB limit
            
            return {
                usedBytes: totalBytes,
                usedMB: totalMB.toFixed(2),
                totalMB: '5',
                percentage: Math.min(percentage, 100).toFixed(1),
                itemsCount: localStorage.length
            };
        } catch (error) {
            console.error('Error getting storage usage:', error);
            return {
                usedBytes: 0,
                usedMB: '0',
                totalMB: '5',
                percentage: '0',
                itemsCount: 0
            };
        }
    }

    // Backup and restore
    static createBackup() {
        const data = this.exportData();
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        
        return {
            data: data,
            url: url,
            filename: `emsi-library-backup-${timestamp}.json`,
            timestamp: new Date().toISOString()
        };
    }

    // Validation methods
    static validateBook(book) {
        const errors = [];
        
        if (!book.title || book.title.trim().length < 2) {
            errors.push('Le titre doit contenir au moins 2 caractères');
        }
        
        if (!book.author || book.author.trim().length < 2) {
            errors.push('L\'auteur doit contenir au moins 2 caractères');
        }
        
        if (!book.isbn || !/^[0-9-]{10,17}$/.test(book.isbn)) {
            errors.push('ISBN invalide');
        }
        
        if (book.copies !== undefined && (book.copies < 0 || !Number.isInteger(book.copies))) {
            errors.push('Le nombre de copies doit être un entier positif');
        }
        
        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    static validateUser(user) {
        const errors = [];
        
        if (!user.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) {
            errors.push('Email invalide');
        }
        
        if (!user.password || user.password.length < 6) {
            errors.push('Le mot de passe doit contenir au moins 6 caractères');
        }
        
        if (!user.firstName || user.firstName.trim().length < 2) {
            errors.push('Le prénom doit contenir au moins 2 caractères');
        }
        
        if (!user.lastName || user.lastName.trim().length < 2) {
            errors.push('Le nom doit contenir au moins 2 caractères');
        }
        
        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    // Utility methods
    static generateId() {
        return Date.now() + Math.floor(Math.random() * 1000);
    }

    static formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    static getDaysBetween(date1, date2) {
        const d1 = new Date(date1);
        const d2 = new Date(date2);
        const diffTime = Math.abs(d2 - d1);
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }
}

// Initialisation automatique des données de démo si nécessaire
document.addEventListener('DOMContentLoaded', () => {
    // Vérifier si c'est la première fois
    if (localStorage.getItem('emsi_library_initialized') !== 'true') {
        console.log('First time initialization...');
        
        // Initialiser les données de démo
        const result = Storage.initializeSampleData();
        
        if (result.success) {
            console.log('Initialization successful:', result.message);
            if (result.adminCredentials) {
                console.log('Admin credentials:', result.adminCredentials);
            }
        }
        
        // Marquer comme initialisé
        localStorage.setItem('emsi_library_initialized', 'true');
    }
    
    // Mettre à jour les statistiques
    Storage.updateStatistics();
});

// Exposer globalement
window.Storage = Storage;
console.log('Storage module loaded and initialized');