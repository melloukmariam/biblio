class Notification {
    constructor(user, type, message, relatedItem = null) {
        this.id = 'notif_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        this.userId = user.id;
        this.userName = user.name;
        this.type = type; // 'overdue', 'reminder', 'available', 'system'
        this.message = message;
        this.relatedItem = relatedItem; // Loan, Book, etc.
        this.createdAt = new Date();
        this.read = false;
        this.sent = false;
        this.sentAt = null;
    }

    markAsRead() {
        this.read = true;
        return this;
    }

    markAsSent() {
        this.sent = true;
        this.sentAt = new Date();
        return this;
    }

    getNotificationInfo() {
        return {
            id: this.id,
            user: this.userName,
            type: this.type,
            message: this.message,
            createdAt: this.createdAt.toLocaleDateString() + ' ' + this.createdAt.toLocaleTimeString(),
            read: this.read,
            sent: this.sent,
            sentAt: this.sentAt ? this.sentAt.toLocaleString() : null,
            priority: this.getPriority()
        };
    }

    getPriority() {
        const priorities = {
            'overdue': 1, // Haute priorité
            'reminder': 2, // Moyenne priorité
            'available': 3, // Basse priorité
            'system': 4    // Très basse priorité
        };
        return priorities[this.type] || 5;
    }

    getIcon() {
        const icons = {
            'overdue': '⚠️',
            'reminder': '⏰',
            'available': '📚',
            'system': 'ℹ️'
        };
        return icons[this.type] || '📢';
    }
}

class NotificationService {
    constructor() {
        this.notifications = [];
        this.notificationQueue = [];
    }

    // Création de notifications
    createOverdueNotification(user, loan) {
        const message = `Livre en retard: "${loan.book.title}". Retard: ${loan.getDaysOverdue()} jour(s). Amende: ${loan.calculateFine()}€`;
        return new Notification(user, 'overdue', message, loan);
    }

    createReminderNotification(user, loan, daysBefore = 2) {
        const message = `Rappel: "${loan.book.title}" à retourner dans ${daysBefore} jour(s) (${loan.dueDate.toLocaleDateString()})`;
        return new Notification(user, 'reminder', message, loan);
    }

    createAvailableNotification(user, book) {
        const message = `Livre disponible: "${book.title}" est maintenant disponible à l'emprunt`;
        return new Notification(user, 'available', message, book);
    }

    createSystemNotification(user, message) {
        return new Notification(user, 'system', message);
    }

    // Gestion des notifications
    addNotification(notification) {
        this.notifications.push(notification);
        this.notificationQueue.push(notification);
        this.sortNotifications();
        return notification;
    }

    sortNotifications() {
        this.notifications.sort((a, b) => a.getPriority() - b.getPriority());
    }

    getUserNotifications(userId, unreadOnly = false) {
        let userNotifs = this.notifications.filter(n => n.userId === userId);
        if (unreadOnly) {
            userNotifs = userNotifs.filter(n => !n.read);
        }
        return userNotifs.sort((a, b) => b.createdAt - a.createdAt);
    }

    markAsRead(notificationId) {
        const notif = this.notifications.find(n => n.id === notificationId);
        if (notif) {
            notif.markAsRead();
        }
        return notif;
    }

    markAllAsRead(userId) {
        this.notifications
            .filter(n => n.userId === userId && !n.read)
            .forEach(n => n.markAsRead());
    }

    deleteNotification(notificationId) {
        this.notifications = this.notifications.filter(n => n.id !== notificationId);
    }

    // Simulation d'envoi
    sendNotifications() {
        const unsent = this.notificationQueue.filter(n => !n.sent);
        
        unsent.forEach(notification => {
            this.sendNotification(notification);
            notification.markAsSent();
        });

        this.notificationQueue = [];
        return unsent.length;
    }

    sendNotification(notification) {
        // Simulation d'envoi (dans la réalité, ça pourrait être un email, SMS, etc.)
        console.log(`Envoi notification à ${notification.userName}: ${notification.message}`);
        
        // Ici, vous intégreriez votre service d'envoi:
        // - Email: nodemailer, SendGrid, etc.
        // - SMS: Twilio, etc.
        // - Notification push: Firebase, OneSignal, etc.
        
        return true;
    }

    // Vérification automatique (à appeler périodiquement)
    checkForNotifications(library) {
        const now = new Date();
        
        // Vérifier les retards
        library.loans.forEach(loan => {
            if (loan.isOverdue() && !loan.returned) {
                const user = library.getUser(loan.user.id);
                const existingNotif = this.notifications.find(n => 
                    n.type === 'overdue' && 
                    n.relatedItem && 
                    n.relatedItem.id === loan.id
                );
                
                if (!existingNotif) {
                    this.addNotification(this.createOverdueNotification(user, loan));
                }
            }
        });

        // Envoyer les notifications en attente
        this.sendNotifications();
    }

    getStats() {
        const total = this.notifications.length;
        const unread = this.notifications.filter(n => !n.read).length;
        const unsent = this.notifications.filter(n => !n.sent).length;
        
        return {
            total,
            unread,
            unsent,
            byType: this.getNotificationsByType()
        };
    }

    getNotificationsByType() {
        const types = {};
        this.notifications.forEach(notif => {
            types[notif.type] = (types[notif.type] || 0) + 1;
        });
        return types;
    }
}

class NotificationUI {
    static displayNotificationPanel(service, userId, containerId = 'notification-panel') {
        const container = document.getElementById(containerId);
        if (!container) return;

        const notifications = service.getUserNotifications(userId);
        const unreadCount = notifications.filter(n => !n.read).length;

        container.innerHTML = `
            <div class="notification-header">
                <h3>Notifications ${unreadCount > 0 ? `(${unreadCount})` : ''}</h3>
                ${unreadCount > 0 ? 
                    `<button onclick="NotificationUI.markAllAsRead('${userId}')" class="mark-all-btn">
                        Tout marquer comme lu
                    </button>` : 
                    ''}
            </div>
            
            ${notifications.length === 0 ? 
                '<p class="no-notifications">Aucune notification</p>' : 
                this.renderNotificationsList(notifications)}
            
            <div class="notification-stats">
                <small>${notifications.length} notification(s) au total</small>
            </div>
        `;
    }

    static renderNotificationsList(notifications) {
        let html = '<div class="notifications-list">';
        
        notifications.forEach(notif => {
            const info = notif.getNotificationInfo();
            const readClass = notif.read ? 'read' : 'unread';
            
            html += `
                <div class="notification-item ${readClass}" onclick="NotificationUI.toggleRead('${notif.id}')">
                    <div class="notif-icon">${notif.getIcon()}</div>
                    <div class="notif-content">
                        <p class="notif-message">${info.message}</p>
                        <small class="notif-time">${info.createdAt}</small>
                    </div>
                    ${!notif.read ? '<div class="unread-dot"></div>' : ''}
                    <button onclick="NotificationUI.deleteNotification('${notif.id}', event)" 
                            class="delete-notif-btn">
                        ×
                    </button>
                </div>
            `;
        });
        
        html += '</div>';
        return html;
    }

    static showNotificationBell(containerId = 'notification-bell') {
        const container = document.getElementById(containerId);
        if (!container) return;

        // Simuler un nombre de notifications non lues
        const unreadCount = 3; // À remplacer par le vrai compte
        
        container.innerHTML = `
            <div class="bell-container" onclick="NotificationUI.showPanel()">
                <span class="bell-icon">🔔</span>
                ${unreadCount > 0 ? 
                    `<span class="notification-count">${unreadCount}</span>` : 
                    ''}
            </div>
            <div id="notification-dropdown" class="notification-dropdown"></div>
        `;
    }

    static showPanel() {
        // Afficher/masquer le panneau de notifications
        const dropdown = document.getElementById('notification-dropdown');
        if (dropdown) {
            dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
            // Remplir avec les notifications actuelles
            // NotificationUI.displayNotificationPanel(service, userId, 'notification-dropdown');
        }
    }

    static toggleRead(notificationId) {
        // Marquer comme lu/non lu
        console.log(`Basculer état de lecture pour ${notificationId}`);
        // notificationService.markAsRead(notificationId);
    }

    static markAllAsRead(userId) {
        // Marquer toutes comme lues
        console.log(`Marquer toutes comme lues pour ${userId}`);
        // notificationService.markAllAsRead(userId);
        alert("Toutes les notifications marquées comme lues");
    }

    static deleteNotification(notificationId, event) {
        event.stopPropagation(); // Empêcher le clic sur la notification
        if (confirm("Supprimer cette notification ?")) {
            console.log(`Supprimer notification ${notificationId}`);
            // notificationService.deleteNotification(notificationId);
        }
    }

    static showNotificationSettings(containerId = 'notification-settings') {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = `
            <h3>Paramètres de notifications</h3>
            <div class="settings-form">
                <div class="setting-item">
                    <label>
                        <input type="checkbox" checked>
                        Notifications par email
                    </label>
                </div>
                <div class="setting-item">
                    <label>
                        <input type="checkbox" checked>
                        Rappels de retour
                    </label>
                </div>
                <div class="setting-item">
                    <label>
                        <input type="checkbox">
                        Notifications de nouveaux livres
                    </label>
                </div>
                <div class="setting-item">
                    <label>
                        <input type="checkbox" checked>
                        Alertes de retard
                    </label>
                </div>
                <button onclick="NotificationUI.saveSettings()">Enregistrer</button>
            </div>
        `;
    }

    static saveSettings() {
        alert("Paramètres de notifications enregistrés!");
    }
}

// Initialisation du service
// const notificationService = new NotificationService();