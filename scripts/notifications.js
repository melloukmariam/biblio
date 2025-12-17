// Notifications management module
class Notifications {
    static async init() {
        this.setupEventListeners();
        await this.loadNotifications();
        this.setupRealTimeChecks();
    }

    static setupEventListeners() {
        // Notifications button
        const notificationsBtn = document.getElementById('notifications-btn');
        if (notificationsBtn) {
            notificationsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleNotificationsPanel();
            });
        }

        // Mark all as read
        document.addEventListener('click', (e) => {
            if (e.target.closest('#mark-all-read')) {
                e.preventDefault();
                this.markAllAsRead();
            }
            
            if (e.target.closest('.mark-as-read')) {
                const notificationId = parseInt(e.target.closest('.mark-as-read').dataset.id);
                this.markAsRead(notificationId);
            }
            
            if (e.target.closest('.delete-notification')) {
                const notificationId = parseInt(e.target.closest('.delete-notification').dataset.id);
                this.deleteNotification(notificationId);
            }
        });

        // Close notifications panel when clicking outside
        document.addEventListener('click', (e) => {
            const panel = document.getElementById('notifications-panel');
            const btn = document.getElementById('notifications-btn');
            
            if (panel && panel.classList.contains('active') && 
                !panel.contains(e.target) && 
                !btn.contains(e.target)) {
                panel.classList.remove('active');
            }
        });
    }

    static async loadNotifications() {
        try {
            const currentUser = Storage.getCurrentUser();
            if (!currentUser) return;

            const allNotifications = Storage.getNotifications();
            const userNotifications = allNotifications
                .filter(n => n.userId === currentUser.id)
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

            this.renderNotifications(userNotifications);
            this.updateNotificationBadge(userNotifications);

        } catch (error) {
            console.error('Error loading notifications:', error);
        }
    }

    static renderNotifications(notifications) {
        const container = document.getElementById('notifications-list');
        if (!container) return;

        if (notifications.length === 0) {
            container.innerHTML = `
                <div class="empty-notifications">
                    <i class="fas fa-bell-slash"></i>
                    <p>Aucune notification</p>
                </div>
            `;
            return;
        }

        let html = '';
        
        // Group by date
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        
        const lastWeek = new Date(today);
        lastWeek.setDate(lastWeek.getDate() - 7);

        const grouped = {
            today: [],
            yesterday: [],
            thisWeek: [],
            older: []
        };

        notifications.forEach(notification => {
            const notifDate = new Date(notification.createdAt);
            notifDate.setHours(0, 0, 0, 0);

            if (notifDate.getTime() === today.getTime()) {
                grouped.today.push(notification);
            } else if (notifDate.getTime() === yesterday.getTime()) {
                grouped.yesterday.push(notification);
            } else if (notifDate > lastWeek) {
                grouped.thisWeek.push(notification);
            } else {
                grouped.older.push(notification);
            }
        });

        // Render each group
        Object.entries(grouped).forEach(([period, periodNotifications]) => {
            if (periodNotifications.length > 0) {
                html += this.renderNotificationGroup(period, periodNotifications);
            }
        });

        container.innerHTML = html;
    }

    static renderNotificationGroup(period, notifications) {
        const periodLabels = {
            today: 'Aujourd\'hui',
            yesterday: 'Hier',
            thisWeek: 'Cette semaine',
            older: 'Plus anciennes'
        };

        return `
            <div class="notification-group">
                <div class="group-header">
                    <h4>${periodLabels[period]}</h4>
                    <span class="group-count">${notifications.length}</span>
                </div>
                <div class="group-items">
                    ${notifications.map(notification => this.renderNotificationItem(notification)).join('')}
                </div>
            </div>
        `;
    }

    static renderNotificationItem(notification) {
        const icon = this.getNotificationIcon(notification.type);
        const timeAgo = this.getTimeAgo(notification.createdAt);
        
        return `
            <div class="notification-item ${notification.read ? '' : 'unread'}" data-id="${notification.id}">
                <div class="notification-icon">
                    <i class="fas fa-${icon} ${notification.type}"></i>
                </div>
                <div class="notification-content">
                    <div class="notification-title">${notification.title}</div>
                    <div class="notification-message">${notification.message}</div>
                    <div class="notification-meta">
                        <span class="notification-time">${timeAgo}</span>
                        <div class="notification-actions">
                            ${!notification.read ? `
                                <button class="btn-link mark-as-read" data-id="${notification.id}" title="Marquer comme lu">
                                    <i class="fas fa-check"></i>
                                </button>
                            ` : ''}
                            <button class="btn-link delete-notification" data-id="${notification.id}" title="Supprimer">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    static getNotificationIcon(type) {
        const icons = {
            'info': 'info-circle',
            'success': 'check-circle',
            'warning': 'exclamation-triangle',
            'error': 'times-circle',
            'new_loan': 'handshake',
            'return': 'undo',
            'overdue': 'exclamation-circle',
            'extension': 'calendar-plus',
            'system': 'cog',
            'reminder': 'bell'
        };
        return icons[type] || 'bell';
    }

    static getTimeAgo(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor((now - date) / 1000);
        
        if (diffInSeconds < 60) {
            return 'À l\'instant';
        } else if (diffInSeconds < 3600) {
            const minutes = Math.floor(diffInSeconds / 60);
            return `Il y a ${minutes} minute${minutes > 1 ? 's' : ''}`;
        } else if (diffInSeconds < 86400) {
            const hours = Math.floor(diffInSeconds / 3600);
            return `Il y a ${hours} heure${hours > 1 ? 's' : ''}`;
        } else if (diffInSeconds < 604800) {
            const days = Math.floor(diffInSeconds / 86400);
            return `Il y a ${days} jour${days > 1 ? 's' : ''}`;
        } else {
            return date.toLocaleDateString('fr-FR');
        }
    }

    static updateNotificationBadge(notifications) {
        const unreadCount = notifications.filter(n => !n.read).length;
        const badgeElements = document.querySelectorAll('.notification-badge, .badge');
        
        badgeElements.forEach(badge => {
            if (badge.closest('#notifications-btn')) {
                badge.textContent = unreadCount > 0 ? unreadCount : '';
                badge.style.display = unreadCount > 0 ? 'flex' : 'none';
            }
        });
    }

    static toggleNotificationsPanel() {
        const panel = document.getElementById('notifications-panel');
        if (!panel) {
            this.createNotificationsPanel();
            return;
        }

        panel.classList.toggle('active');
        
        if (panel.classList.contains('active')) {
            // Mark all as read when opening panel
            this.markAllAsRead();
        }
    }

    static createNotificationsPanel() {
        const panel = document.createElement('div');
        panel.id = 'notifications-panel';
        panel.className = 'notifications-panel';
        
        panel.innerHTML = `
            <div class="panel-header">
                <h3><i class="fas fa-bell"></i> Notifications</h3>
                <div class="panel-actions">
                    <button class="btn-link" id="mark-all-read">
                        <i class="fas fa-check-double"></i> Tout marquer comme lu
                    </button>
                    <button class="btn-link panel-close">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
            <div class="panel-body">
                <div id="notifications-list"></div>
            </div>
            <div class="panel-footer">
                <a href="#" class="view-all">Voir toutes les notifications</a>
            </div>
        `;

        document.body.appendChild(panel);
        
        // Load notifications
        this.loadNotifications();
        
        // Add event listeners
        const closeBtn = panel.querySelector('.panel-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                panel.classList.remove('active');
            });
        }

        const viewAllLink = panel.querySelector('.view-all');
        if (viewAllLink) {
            viewAllLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.showAllNotifications();
            });
        }

        // Show panel
        panel.classList.add('active');
    }

    static async markAsRead(notificationId) {
        try {
            const notifications = Storage.getNotifications();
            const notificationIndex = notifications.findIndex(n => n.id === notificationId);
            
            if (notificationIndex !== -1 && !notifications[notificationIndex].read) {
                notifications[notificationIndex].read = true;
                notifications[notificationIndex].readAt = new Date().toISOString();
                
                Storage.setNotifications(notifications);
                await this.loadNotifications();
                
                // Show success toast
                UI.showToast('Notification marquée comme lue', 'success');
            }
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    }

    static async markAllAsRead() {
        try {
            const currentUser = Storage.getCurrentUser();
            if (!currentUser) return;

            const notifications = Storage.getNotifications();
            const updatedNotifications = notifications.map(notification => {
                if (notification.userId === currentUser.id && !notification.read) {
                    return {
                        ...notification,
                        read: true,
                        readAt: new Date().toISOString()
                    };
                }
                return notification;
            });

            Storage.setNotifications(updatedNotifications);
            await this.loadNotifications();
            
            UI.showToast('Toutes les notifications ont été marquées comme lues', 'success');

        } catch (error) {
            console.error('Error marking all notifications as read:', error);
        }
    }

    static async deleteNotification(notificationId) {
        try {
            const notifications = Storage.getNotifications();
            const updatedNotifications = notifications.filter(n => n.id !== notificationId);
            
            Storage.setNotifications(updatedNotifications);
            await this.loadNotifications();
            
            UI.showToast('Notification supprimée', 'success');

        } catch (error) {
            console.error('Error deleting notification:', error);
        }
    }

    static async deleteAllNotifications() {
        if (!confirm('Êtes-vous sûr de vouloir supprimer toutes les notifications ?')) {
            return;
        }

        try {
            const currentUser = Storage.getCurrentUser();
            if (!currentUser) return;

            const notifications = Storage.getNotifications();
            const updatedNotifications = notifications.filter(n => n.userId !== currentUser.id);
            
            Storage.setNotifications(updatedNotifications);
            await this.loadNotifications();
            
            UI.showToast('Toutes les notifications ont été supprimées', 'success');

        } catch (error) {
            console.error('Error deleting all notifications:', error);
        }
    }

    static showAllNotifications() {
        const currentUser = Storage.getCurrentUser();
        if (!currentUser) return;

        const allNotifications = Storage.getNotifications();
        const userNotifications = allNotifications
            .filter(n => n.userId === currentUser.id)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        const modalContent = `
            <div class="all-notifications">
                <div class="notifications-header">
                    <h4><i class="fas fa-bell"></i> Toutes mes notifications</h4>
                    <div class="notifications-actions">
                        <button class="btn btn-sm btn-secondary" id="mark-all-modal-read">
                            <i class="fas fa-check-double"></i> Tout marquer comme lu
                        </button>
                        <button class="btn btn-sm btn-danger" id="delete-all-notifications">
                            <i class="fas fa-trash"></i> Tout supprimer
                        </button>
                    </div>
                </div>
                
                <div class="notifications-list">
                    ${userNotifications.length > 0 ? 
                        userNotifications.map(notification => this.renderNotificationItem(notification)).join('') :
                        '<div class="empty-notifications"><i class="fas fa-bell-slash"></i><p>Aucune notification</p></div>'
                    }
                </div>
            </div>
        `;

        UI.showCustomModal('Mes Notifications', modalContent, [
            { text: 'Fermer', class: 'btn-secondary', action: 'close' }
        ]);

        // Add event listeners for modal buttons
        setTimeout(() => {
            const markAllBtn = document.getElementById('mark-all-modal-read');
            if (markAllBtn) {
                markAllBtn.addEventListener('click', async () => {
                    await this.markAllAsRead();
                    UI.hideModal('custom-modal');
                    this.showAllNotifications();
                });
            }

            const deleteAllBtn = document.getElementById('delete-all-notifications');
            if (deleteAllBtn) {
                deleteAllBtn.addEventListener('click', async () => {
                    await this.deleteAllNotifications();
                    UI.hideModal('custom-modal');
                });
            }
        }, 100);
    }

    static create(notification) {
        try {
            const notifications = Storage.getNotifications();
            
            // Add ID and timestamp if not present
            const newNotification = {
                id: Date.now(),
                createdAt: new Date().toISOString(),
                read: false,
                ...notification
            };

            const updatedNotifications = [...notifications, newNotification];
            Storage.setNotifications(updatedNotifications);

            // Update UI if user is currently logged in
            const currentUser = Storage.getCurrentUser();
            if (currentUser && currentUser.id === notification.userId) {
                this.loadNotifications();
                
                // Show desktop notification if supported
                if (Notification.permission === 'granted') {
                    this.showDesktopNotification(newNotification);
                }
            }

            return newNotification;

        } catch (error) {
            console.error('Error creating notification:', error);
            return null;
        }
    }

    static showDesktopNotification(notification) {
        if (!('Notification' in window)) return;

        if (Notification.permission === 'granted') {
            const options = {
                body: notification.message,
                icon: '/favicon.ico',
                badge: '/favicon.ico'
            };

            const desktopNotification = new Notification(notification.title, options);
            
            desktopNotification.onclick = function() {
                window.focus();
                this.close();
            };

            setTimeout(() => desktopNotification.close(), 5000);
        }
    }

    static requestNotificationPermission() {
        if (!('Notification' in window)) {
            UI.showToast('Les notifications ne sont pas supportées par ce navigateur', 'warning');
            return;
        }

        if (Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    UI.showToast('Notifications autorisées', 'success');
                } else if (permission === 'denied') {
                    UI.showToast('Notifications refusées', 'warning');
                }
            });
        } else if (Notification.permission === 'denied') {
            UI.showToast('Les notifications ont été refusées. Veuillez les autoriser dans les paramètres du navigateur.', 'warning');
        }
    }

    static setupRealTimeChecks() {
        // Check for overdue loans every hour
        setInterval(async () => {
            await this.checkOverdueLoans();
        }, 3600000); // 1 hour

        // Check for upcoming due dates every 30 minutes
        setInterval(async () => {
            await this.checkUpcomingDueDates();
        }, 1800000); // 30 minutes
    }

    static async checkOverdueLoans() {
        try {
            const loans = Storage.getLoans();
            const today = new Date();

            const overdueLoans = loans.filter(loan => {
                if (loan.status !== 'active') return false;
                const dueDate = new Date(loan.dueDate);
                return dueDate < today;
            });

            // Create notifications for overdue loans
            overdueLoans.forEach(loan => {
                const user = Storage.getUserById(loan.userId);
                const book = Storage.getBookById(loan.bookId);
                
                if (user && book) {
                    // Check if notification already exists
                    const notifications = Storage.getNotifications();
                    const existingNotification = notifications.find(n => 
                        n.userId === user.id && 
                        n.type === 'overdue' && 
                        n.data?.loanId === loan.id &&
                        new Date(n.createdAt) > new Date(Date.now() - 86400000) // Last 24 hours
                    );

                    if (!existingNotification) {
                        this.create({
                            userId: user.id,
                            type: 'overdue',
                            title: 'Livre en retard',
                            message: `Le livre "${book.title}" est en retard. Veuillez le retourner dès que possible.`,
                            data: { loanId: loan.id, bookId: book.id },
                            read: false
                        });
                    }
                }
            });

        } catch (error) {
            console.error('Error checking overdue loans:', error);
        }
    }

    static async checkUpcomingDueDates() {
        try {
            const loans = Storage.getLoans();
            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);

            const upcomingLoans = loans.filter(loan => {
                if (loan.status !== 'active') return false;
                const dueDate = new Date(loan.dueDate);
                dueDate.setHours(0, 0, 0, 0);
                tomorrow.setHours(0, 0, 0, 0);
                return dueDate.getTime() === tomorrow.getTime();
            });

            // Create notifications for upcoming due dates
            upcomingLoans.forEach(loan => {
                const user = Storage.getUserById(loan.userId);
                const book = Storage.getBookById(loan.bookId);
                
                if (user && book) {
                    // Check if notification already exists
                    const notifications = Storage.getNotifications();
                    const existingNotification = notifications.find(n => 
                        n.userId === user.id && 
                        n.type === 'reminder' && 
                        n.data?.loanId === loan.id &&
                        new Date(n.createdAt) > new Date(Date.now() - 43200000) // Last 12 hours
                    );

                    if (!existingNotification) {
                        this.create({
                            userId: user.id,
                            type: 'reminder',
                            title: 'Rappel de retour',
                            message: `Le livre "${book.title}" doit être retourné demain.`,
                            data: { loanId: loan.id, bookId: book.id },
                            read: false
                        });
                    }
                }
            });

        } catch (error) {
            console.error('Error checking upcoming due dates:', error);
        }
    }

    static async sendSystemNotification(title, message, type = 'info') {
        const currentUser = Storage.getCurrentUser();
        if (!currentUser) return;

        return this.create({
            userId: currentUser.id,
            type: type,
            title: title,
            message: message,
            read: false
        });
    }

    static async sendBulkNotification(userIds, title, message, type = 'info') {
        try {
            userIds.forEach(userId => {
                this.create({
                    userId: userId,
                    type: type,
                    title: title,
                    message: message,
                    read: false
                });
            });

            return {
                success: true,
                message: `Notification envoyée à ${userIds.length} utilisateur(s)`
            };

        } catch (error) {
            console.error('Error sending bulk notification:', error);
            return {
                success: false,
                message: 'Erreur lors de l\'envoi des notifications'
            };
        }
    }
}

// Initialize notifications module when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    Notifications.init();
    
    // Request notification permission on first load
    if (Storage.getCurrentUser()) {
        Notifications.requestNotificationPermission();
    }
});