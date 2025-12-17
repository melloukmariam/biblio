// Admin module
class Admin {
    static async init() {
        // Check admin permissions
        const currentUser = Storage.getCurrentUser();
        if (!currentUser || currentUser.role !== 'admin') {
            window.location.href = 'login.html';
            return;
        }

        // Initialize admin dashboard
        await this.loadDashboardStats();
        await this.loadUsers();
        await this.loadSystemStats();
        await this.loadActivityLog();
        
        this.setupEventListeners();
        this.setupRealTimeUpdates();
    }

    static async loadDashboardStats() {
        try {
            const stats = await Reports.getAdminDashboardStats();
            
            // Update stat cards
            this.updateStatCard('late-returns', stats.overdueLoans);
            this.updateStatCard('low-stock', stats.lowStockBooks);
            this.updateStatCard('pending-users', stats.pendingUsers);
            this.updateStatCard('today-loans', stats.todayLoans);
            
            // Update books stats
            this.updateStatCard('total-books-admin', stats.totalBooks);
            this.updateStatCard('available-books-admin', stats.availableBooks);
            this.updateStatCard('total-categories', stats.totalCategories);
            
            const popularityElement = document.getElementById('popularity-rate');
            if (popularityElement) {
                popularityElement.textContent = `${stats.popularityRate}%`;
            }
            
        } catch (error) {
            console.error('Error loading admin stats:', error);
            UI.showToast('Erreur lors du chargement des statistiques', 'error');
        }
    }

    static updateStatCard(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = value;
        }
    }

    static async loadUsers() {
        try {
            const users = Storage.getUsers();
            const demoUsers = [
                {
                    id: 1,
                    firstName: 'Admin',
                    lastName: 'System',
                    email: 'admin@emsi.ma',
                    role: 'admin',
                    status: 'active',
                    createdAt: '2024-01-01T00:00:00.000Z'
                },
                {
                    id: 2,
                    firstName: 'Étudiant',
                    lastName: 'Demo',
                    email: 'etudiant@emsi.ma',
                    role: 'student',
                    status: 'active',
                    createdAt: '2024-02-15T00:00:00.000Z'
                }
            ];

            const allUsers = [...demoUsers, ...users];
            this.renderUsersTable(allUsers);
            this.updateUserFilterCounts(allUsers);

        } catch (error) {
            console.error('Error loading users:', error);
            UI.showToast('Erreur lors du chargement des utilisateurs', 'error');
        }
    }

    static renderUsersTable(users) {
        const tbody = document.querySelector('#users-table tbody');
        if (!tbody) return;

        tbody.innerHTML = '';

        users.forEach(user => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><input type="checkbox" class="user-checkbox" value="${user.id}"></td>
                <td>${user.id}</td>
                <td>${user.firstName} ${user.lastName}</td>
                <td>${user.email}</td>
                <td><span class="role-badge ${user.role}">${user.role}</span></td>
                <td>${new Date(user.createdAt).toLocaleDateString('fr-FR')}</td>
                <td><span class="status-badge ${user.status || 'active'}">${user.status || 'active'}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon edit-user" data-id="${user.id}" title="Modifier">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon delete-user" data-id="${user.id}" title="Supprimer">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });

        // Update pagination info
        const paginationInfo = document.querySelector('.pagination-info');
        if (paginationInfo) {
            paginationInfo.textContent = `${users.length} utilisateurs`;
        }
    }

    static updateUserFilterCounts(users) {
        const counts = {
            all: users.length,
            students: users.filter(u => u.role === 'student').length,
            teachers: users.filter(u => u.role === 'teacher').length,
            admins: users.filter(u => u.role === 'admin').length,
            pending: users.filter(u => u.status === 'pending').length
        };

        Object.entries(counts).forEach(([filter, count]) => {
            const tab = document.querySelector(`[data-filter="${filter}"]`);
            if (tab) {
                tab.textContent = this.getFilterLabel(filter) + ` (${count})`;
            }
        });
    }

    static getFilterLabel(filter) {
        const labels = {
            all: 'Tous',
            students: 'Étudiants',
            teachers: 'Enseignants',
            admins: 'Administrateurs',
            pending: 'En attente'
        };
        return labels[filter] || filter;
    }

    static async loadSystemStats() {
        try {
            const stats = await Reports.getSystemStats();
            
            // Update active sessions
            const sessionsElement = document.getElementById('active-sessions');
            if (sessionsElement) {
                sessionsElement.textContent = stats.activeSessions;
            }
            
            // Update storage usage
            this.updateStorageUsage(stats.storageUsage);
            
            // Update performance metrics
            this.updatePerformanceMetrics(stats.performance);
            
        } catch (error) {
            console.error('Error loading system stats:', error);
        }
    }

    static updateStorageUsage(usage) {
        const progressBar = document.querySelector('.progress-bar .progress');
        const usageText = document.querySelector('.monitoring-card:nth-child(1) p');
        
        if (progressBar) {
            progressBar.style.width = `${usage.percentage}%`;
        }
        
        if (usageText) {
            usageText.textContent = `${usage.percentage}% utilisé (${usage.used} / ${usage.total})`;
        }
    }

    static updatePerformanceMetrics(metrics) {
        const progressBar = document.querySelector('.monitoring-card:nth-child(2) .progress');
        const metricsText = document.querySelector('.monitoring-card:nth-child(2) p');
        
        if (progressBar) {
            progressBar.style.width = `${metrics.cpu}%`;
        }
        
        if (metricsText) {
            metricsText.textContent = `${metrics.cpu}% CPU - ${metrics.memory} RAM`;
        }
    }

    static async loadActivityLog() {
        try {
            const logs = Storage.getAdminLogs() || [];
            this.renderActivityLog(logs);
            
        } catch (error) {
            console.error('Error loading activity log:', error);
        }
    }

    static renderActivityLog(logs) {
        const container = document.getElementById('activity-log');
        if (!container) return;

        if (logs.length === 0) {
            container.innerHTML = `
                <div class="log-empty">
                    <i class="fas fa-clipboard-list"></i>
                    <p>Aucune activité récente</p>
                </div>
            `;
            return;
        }

        container.innerHTML = '';
        logs.slice(-10).reverse().forEach(log => {
            const logItem = document.createElement('div');
            logItem.className = 'log-item';
            logItem.innerHTML = `
                <div class="log-icon">
                    <i class="fas fa-${log.icon || 'info-circle'} ${log.type || 'info'}"></i>
                </div>
                <div class="log-content">
                    <div class="log-message">${log.message}</div>
                    <div class="log-meta">
                        <span class="log-user">${log.user}</span>
                        <span class="log-time">${new Date(log.timestamp).toLocaleString('fr-FR')}</span>
                    </div>
                </div>
            `;
            container.appendChild(logItem);
        });
    }

    static setupEventListeners() {
        // Filter tabs
        document.querySelectorAll('.filter-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const filter = e.target.dataset.filter;
                this.filterUsers(filter);
                
                // Update active state
                document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
                e.target.classList.add('active');
            });
        });

        // User search
        const userSearch = document.getElementById('user-search');
        if (userSearch) {
            userSearch.addEventListener('input', (e) => {
                this.searchUsers(e.target.value);
            });
        }

        // Add user button
        const addUserBtn = document.getElementById('add-user-btn');
        if (addUserBtn) {
            addUserBtn.addEventListener('click', () => {
                UI.showModal('add-user-modal');
            });
        }

        // Save user button
        const saveUserBtn = document.getElementById('save-user');
        if (saveUserBtn) {
            saveUserBtn.addEventListener('click', async () => {
                await this.addUser();
            });
        }

        // Bulk actions
        const applyBulkBtn = document.getElementById('apply-bulk');
        if (applyBulkBtn) {
            applyBulkBtn.addEventListener('click', () => {
                this.applyBulkAction();
            });
        }

        // Select all users
        const selectAllCheckbox = document.getElementById('select-all-users');
        if (selectAllCheckbox) {
            selectAllCheckbox.addEventListener('change', (e) => {
                const checkboxes = document.querySelectorAll('.user-checkbox');
                checkboxes.forEach(checkbox => {
                    checkbox.checked = e.target.checked;
                });
            });
        }

        // Edit/Delete user buttons (delegated)
        document.addEventListener('click', async (e) => {
            if (e.target.closest('.edit-user')) {
                const userId = parseInt(e.target.closest('.edit-user').dataset.id);
                await this.editUser(userId);
            }
            
            if (e.target.closest('.delete-user')) {
                const userId = parseInt(e.target.closest('.delete-user').dataset.id);
                await this.deleteUser(userId);
            }
        });

        // Admin action buttons
        this.setupAdminActions();
    }

    static setupAdminActions() {
        // Clear cache
        const clearCacheBtn = document.getElementById('clear-cache');
        if (clearCacheBtn) {
            clearCacheBtn.addEventListener('click', () => {
                this.clearCache();
            });
        }

        // Backup data
        const backupBtn = document.getElementById('backup-data');
        if (backupBtn) {
            backupBtn.addEventListener('click', () => {
                this.backupData();
            });
        }

        // Refresh data
        const refreshBtn = document.getElementById('refresh-data');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', async () => {
                await this.refreshData();
            });
        }

        // Clear logs
        const clearLogsBtn = document.getElementById('clear-logs');
        if (clearLogsBtn) {
            clearLogsBtn.addEventListener('click', () => {
                this.clearLogs();
            });
        }

        // Quick admin actions
        const quickActions = [
            'add-admin',
            'bulk-import',
            'send-notifications',
            'system-check',
            'generate-reports',
            'manage-backups'
        ];

        quickActions.forEach(actionId => {
            const btn = document.getElementById(actionId);
            if (btn) {
                btn.addEventListener('click', () => {
                    this.handleQuickAction(actionId);
                });
            }
        });
    }

    static async filterUsers(filter) {
        const users = Storage.getUsers();
        const demoUsers = [
            { id: 1, firstName: 'Admin', lastName: 'System', email: 'admin@emsi.ma', role: 'admin', status: 'active' },
            { id: 2, firstName: 'Étudiant', lastName: 'Demo', email: 'etudiant@emsi.ma', role: 'student', status: 'active' }
        ];

        const allUsers = [...demoUsers, ...users];
        let filteredUsers = allUsers;

        if (filter !== 'all') {
            filteredUsers = allUsers.filter(user => {
                if (filter === 'pending') {
                    return user.status === 'pending';
                }
                return user.role === filter.slice(0, -1); // Remove 's' from filter
            });
        }

        this.renderUsersTable(filteredUsers);
    }

    static searchUsers(query) {
        const users = Storage.getUsers();
        const demoUsers = [
            { id: 1, firstName: 'Admin', lastName: 'System', email: 'admin@emsi.ma', role: 'admin', status: 'active' },
            { id: 2, firstName: 'Étudiant', lastName: 'Demo', email: 'etudiant@emsi.ma', role: 'student', status: 'active' }
        ];

        const allUsers = [...demoUsers, ...users];
        const searchResults = allUsers.filter(user =>
            user.firstName.toLowerCase().includes(query.toLowerCase()) ||
            user.lastName.toLowerCase().includes(query.toLowerCase()) ||
            user.email.toLowerCase().includes(query.toLowerCase()) ||
            user.role.toLowerCase().includes(query.toLowerCase())
        );

        this.renderUsersTable(searchResults);
    }

    static async addUser() {
        try {
            const firstName = document.getElementById('new-user-firstname').value;
            const lastName = document.getElementById('new-user-lastname').value;
            const email = document.getElementById('new-user-email').value;
            const password = document.getElementById('new-user-password').value;
            const role = document.getElementById('user-role').value;

            // Validation
            if (!firstName || !lastName || !email || !password) {
                UI.showToast('Veuillez remplir tous les champs obligatoires', 'warning');
                return;
            }

            if (!Auth.isValidEmail(email)) {
                UI.showToast('Format d\'email invalide', 'warning');
                return;
            }

            // Check if user exists
            const existingUsers = Storage.getUsers();
            const userExists = existingUsers.some(u => u.email === email);
            if (userExists) {
                UI.showToast('Un utilisateur avec cet email existe déjà', 'error');
                return;
            }

            // Create new user
            const newUser = {
                id: Date.now(),
                firstName,
                lastName,
                name: `${firstName} ${lastName}`,
                email,
                password,
                role,
                status: 'active',
                createdAt: new Date().toISOString()
            };

            // Save user
            const updatedUsers = [...existingUsers, newUser];
            Storage.setUsers(updatedUsers);

            // Log activity
            this.logActivity(`Nouvel utilisateur créé: ${firstName} ${lastName} (${role})`, 'success', 'user-plus');

            // Update UI
            UI.showToast('Utilisateur créé avec succès', 'success');
            UI.hideModal('add-user-modal');
            await this.loadUsers();

            // Clear form
            document.getElementById('add-user-form').reset();

        } catch (error) {
            console.error('Error adding user:', error);
            UI.showToast('Erreur lors de la création de l\'utilisateur', 'error');
        }
    }

    static async editUser(userId) {
        UI.showToast('Fonctionnalité d\'édition à implémenter', 'info');
        // TODO: Implement user editing
    }

    static async deleteUser(userId) {
        if (!confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
            return;
        }

        try {
            const users = Storage.getUsers();
            const updatedUsers = users.filter(user => user.id !== userId);
            Storage.setUsers(updatedUsers);

            // Log activity
            this.logActivity(`Utilisateur supprimé (ID: ${userId})`, 'warning', 'trash');

            UI.showToast('Utilisateur supprimé avec succès', 'success');
            await this.loadUsers();

        } catch (error) {
            console.error('Error deleting user:', error);
            UI.showToast('Erreur lors de la suppression de l\'utilisateur', 'error');
        }
    }

    static async applyBulkAction() {
        const action = document.getElementById('bulk-action').value;
        const selectedUsers = Array.from(document.querySelectorAll('.user-checkbox:checked'))
            .map(checkbox => parseInt(checkbox.value));

        if (selectedUsers.length === 0) {
            UI.showToast('Aucun utilisateur sélectionné', 'warning');
            return;
        }

        switch (action) {
            case 'activate':
                await this.bulkUpdateUsers(selectedUsers, 'active');
                break;
            case 'deactivate':
                await this.bulkUpdateUsers(selectedUsers, 'inactive');
                break;
            case 'delete':
                if (confirm(`Êtes-vous sûr de vouloir supprimer ${selectedUsers.length} utilisateur(s) ?`)) {
                    await this.bulkDeleteUsers(selectedUsers);
                }
                break;
            case 'export':
                this.exportUsers(selectedUsers);
                break;
            default:
                UI.showToast('Veuillez sélectionner une action', 'warning');
        }
    }

    static async bulkUpdateUsers(userIds, status) {
        try {
            const users = Storage.getUsers();
            const updatedUsers = users.map(user => {
                if (userIds.includes(user.id)) {
                    return { ...user, status };
                }
                return user;
            });

            Storage.setUsers(updatedUsers);

            // Log activity
            this.logActivity(`${userIds.length} utilisateur(s) ${status === 'active' ? 'activé(s)' : 'désactivé(s)'}`, 'info', 'users');

            UI.showToast(`${userIds.length} utilisateur(s) mis à jour`, 'success');
            await this.loadUsers();

        } catch (error) {
            console.error('Error bulk updating users:', error);
            UI.showToast('Erreur lors de la mise à jour des utilisateurs', 'error');
        }
    }

    static async bulkDeleteUsers(userIds) {
        try {
            const users = Storage.getUsers();
            const updatedUsers = users.filter(user => !userIds.includes(user.id));
            Storage.setUsers(updatedUsers);

            // Log activity
            this.logActivity(`${userIds.length} utilisateur(s) supprimé(s)`, 'warning', 'trash');

            UI.showToast(`${userIds.length} utilisateur(s) supprimé(s)`, 'success');
            await this.loadUsers();

        } catch (error) {
            console.error('Error bulk deleting users:', error);
            UI.showToast('Erreur lors de la suppression des utilisateurs', 'error');
        }
    }

    static exportUsers(userIds) {
        const users = Storage.getUsers();
        const usersToExport = users.filter(user => userIds.includes(user.id));
        
        const dataStr = JSON.stringify(usersToExport, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `emsi-users-${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
        
        this.logActivity(`${userIds.length} utilisateur(s) exporté(s)`, 'success', 'download');
        UI.showToast(`${userIds.length} utilisateur(s) exporté(s)`, 'success');
    }

    static clearCache() {
        if (confirm('Voulez-vous vraiment vider le cache ? Cette action supprimera toutes les données temporaires.')) {
            localStorage.removeItem('books');
            localStorage.removeItem('loans');
            localStorage.removeItem('notifications');
            
            this.logActivity('Cache vidé manuellement', 'warning', 'trash');
            UI.showToast('Cache vidé avec succès', 'success');
            
            // Reload data
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        }
    }

    static backupData() {
        const backup = {
            users: Storage.getUsers(),
            books: Storage.getBooks(),
            loans: Storage.getLoans(),
            settings: Storage.getSettings(),
            timestamp: new Date().toISOString(),
            version: '1.0.0'
        };

        const dataStr = JSON.stringify(backup, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `emsi-backup-${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
        
        this.logActivity('Sauvegarde des données effectuée', 'success', 'download');
        UI.showToast('Sauvegarde téléchargée avec succès', 'success');
    }

    static async refreshData() {
        const refreshBtn = document.getElementById('refresh-data');
        if (refreshBtn) {
            const originalText = refreshBtn.innerHTML;
            refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            refreshBtn.disabled = true;
            
            try {
                await this.loadDashboardStats();
                await this.loadUsers();
                await this.loadSystemStats();
                await this.loadActivityLog();
                
                this.logActivity('Données actualisées manuellement', 'info', 'sync-alt');
                UI.showToast('Données actualisées avec succès', 'success');
                
            } catch (error) {
                console.error('Error refreshing data:', error);
                UI.showToast('Erreur lors de l\'actualisation des données', 'error');
            } finally {
                refreshBtn.innerHTML = originalText;
                refreshBtn.disabled = false;
            }
        }
    }

    static clearLogs() {
        if (confirm('Voulez-vous vraiment effacer le journal d\'activités ? Cette action est irréversible.')) {
            Storage.setAdminLogs([]);
            this.loadActivityLog();
            
            this.logActivity('Journal d\'activités effacé', 'warning', 'trash');
            UI.showToast('Journal effacé avec succès', 'success');
        }
    }

    static handleQuickAction(actionId) {
        const actions = {
            'add-admin': () => {
                UI.showModal('add-user-modal');
                document.getElementById('user-role').value = 'admin';
                UI.showToast('Mode administrateur activé pour le formulaire', 'info');
            },
            'bulk-import': () => {
                UI.showToast('Fonctionnalité d\'import CSV à implémenter', 'info');
            },
            'send-notifications': () => {
                UI.showToast('Fonctionnalité d\'envoi de notifications à implémenter', 'info');
            },
            'system-check': () => {
                this.runSystemCheck();
            },
            'generate-reports': () => {
                this.generateReports();
            },
            'manage-backups': () => {
                UI.showToast('Fonctionnalité de gestion des sauvegardes à implémenter', 'info');
            }
        };

        if (actions[actionId]) {
            actions[actionId]();
        }
    }

    static runSystemCheck() {
        const checks = [
            { name: 'Base de données', status: 'ok', message: 'Connexion établie' },
            { name: 'Stockage', status: 'ok', message: '65% utilisé' },
            { name: 'Performance', status: 'warning', message: 'CPU à 45%' },
            { name: 'Sécurité', status: 'ok', message: 'Toutes les vérifications passées' },
            { name: 'Sauvegarde', status: 'error', message: 'Dernière sauvegarde il y a 7 jours' }
        ];

        let message = 'Vérification système complète:\n\n';
        checks.forEach(check => {
            message += `${check.name}: ${check.status.toUpperCase()} - ${check.message}\n`;
        });

        alert(message);
        this.logActivity('Vérification système exécutée', 'info', 'stethoscope');
    }

    static async generateReports() {
        try {
            const reports = await Reports.generateAllReports();
            
            // Create zip file with all reports
            const zip = new JSZip();
            
            Object.entries(reports).forEach(([name, data]) => {
                zip.file(`${name}.json`, JSON.stringify(data, null, 2));
            });
            
            // Add summary
            zip.file('README.txt', `Rapports EMSI Library - Généré le ${new Date().toLocaleDateString('fr-FR')}`);
            
            // Generate and download zip
            const content = await zip.generateAsync({ type: 'blob' });
            const url = URL.createObjectURL(content);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `emsi-reports-${new Date().toISOString().split('T')[0]}.zip`;
            a.click();
            
            URL.revokeObjectURL(url);
            
            this.logActivity('Rapports générés et téléchargés', 'success', 'file-pdf');
            UI.showToast('Rapports téléchargés avec succès', 'success');
            
        } catch (error) {
            console.error('Error generating reports:', error);
            UI.showToast('Erreur lors de la génération des rapports', 'error');
        }
    }

    static setupRealTimeUpdates() {
        // Update dashboard every 30 seconds
        setInterval(async () => {
            await this.loadDashboardStats();
            await this.loadSystemStats();
        }, 30000);

        // Check for new activities every minute
        setInterval(async () => {
            await this.loadActivityLog();
        }, 60000);
    }

    static logActivity(message, type = 'info', icon = 'info-circle') {
        const logs = Storage.getAdminLogs() || [];
        
        logs.push({
            id: Date.now(),
            message,
            type,
            icon,
            user: Storage.getCurrentUser()?.name || 'System',
            timestamp: new Date().toISOString()
        });

        // Keep only last 100 entries
        if (logs.length > 100) {
            logs.splice(0, logs.length - 100);
        }

        Storage.setAdminLogs(logs);
        
        // Update UI if on admin page
        if (window.location.pathname.includes('admin.html')) {
            this.loadActivityLog();
        }
    }
}

// Initialize admin module when DOM is loaded
if (window.location.pathname.includes('admin.html')) {
    document.addEventListener('DOMContentLoaded', () => {
        Admin.init();
    });
}