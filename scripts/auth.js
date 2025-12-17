// Authentication module
class Auth {
    static async login(email, password, rememberMe = false) {
        try {
            // Validate input
            if (!email || !password) {
                throw new Error('Veuillez remplir tous les champs');
            }

            // Get users from storage
            const users = Storage.getUsers();
            
            // Check demo users first
            const demoUsers = [
                {
                    id: 1,
                    email: 'etudiant@emsi.ma',
                    password: 'password123',
                    name: 'Étudiant Demo',
                    firstName: 'Étudiant',
                    lastName: 'Demo',
                    role: 'user',
                    studentId: 'EMSI2024001',
                    phone: '+212 600 000 001',
                    status: 'active',
                    createdAt: '2024-01-01T00:00:00.000Z',
                    favorites: []
                },
                {
                    id: 2,
                    email: 'admin@emsi.ma',
                    password: 'admin123',
                    name: 'Administrateur',
                    firstName: 'Admin',
                    lastName: 'System',
                    role: 'admin',
                    studentId: 'ADMIN001',
                    phone: '+212 600 000 002',
                    status: 'active',
                    createdAt: '2024-01-01T00:00:00.000Z',
                    favorites: []
                }
            ];

            // Combine demo and stored users
            const allUsers = [...demoUsers, ...users];
            
            // Find user
            const user = allUsers.find(u => 
                u.email.toLowerCase() === email.toLowerCase() && 
                u.password === password
            );

            if (!user) {
                throw new Error('Email ou mot de passe incorrect');
            }

            if (user.status === 'inactive' || user.status === 'suspended') {
                throw new Error('Votre compte est désactivé. Contactez l\'administrateur.');
            }

            // Create session
            const session = {
                id: user.id,
                email: user.email,
                name: user.name || `${user.firstName} ${user.lastName}`,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
                studentId: user.studentId,
                phone: user.phone,
                favorites: user.favorites || [],
                loggedIn: true,
                loginTime: new Date().toISOString(),
                lastActivity: new Date().toISOString()
            };

            // Save session
            Storage.setCurrentUser(session);
            
            if (rememberMe) {
                localStorage.setItem('rememberedEmail', email);
            } else {
                localStorage.removeItem('rememberedEmail');
            }

            // Log login activity
            this.logActivity(user.id, 'login', 'Connexion réussie');

            return {
                success: true,
                user: session,
                redirectTo: user.role === 'admin' ? 'admin.html' : 'index.html'
            };

        } catch (error) {
            console.error('Login error:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    static async register(userData) {
        try {
            // Validate input
            const errors = this.validateRegistration(userData);
            if (errors.length > 0) {
                throw new Error(errors.join('\n'));
            }

            // Check if user already exists
            const existingUsers = Storage.getUsers();
            const userExists = existingUsers.some(u => 
                u.email.toLowerCase() === userData.email.toLowerCase()
            );

            if (userExists) {
                throw new Error('Un compte avec cet email existe déjà');
            }

            // Create new user
            const newUser = {
                id: Date.now(),
                firstName: userData.firstName,
                lastName: userData.lastName,
                name: `${userData.firstName} ${userData.lastName}`,
                email: userData.email,
                password: userData.password,
                studentId: userData.studentId || null,
                phone: userData.phone || null,
                role: 'user',
                status: 'active',
                favorites: [],
                stats: {
                    booksBorrowed: 0,
                    readingDays: 0,
                    avgRating: 0
                },
                createdAt: new Date().toISOString(),
                newsletter: userData.newsletter || false,
                settings: {
                    notifications: true,
                    theme: 'light',
                    language: 'fr'
                }
            };

            // Save user
            const updatedUsers = [...existingUsers, newUser];
            Storage.setUsers(updatedUsers);

            // Auto-login
            const session = {
                id: newUser.id,
                email: newUser.email,
                name: newUser.name,
                firstName: newUser.firstName,
                lastName: newUser.lastName,
                role: newUser.role,
                studentId: newUser.studentId,
                phone: newUser.phone,
                favorites: [],
                loggedIn: true,
                loginTime: new Date().toISOString(),
                lastActivity: new Date().toISOString()
            };

            Storage.setCurrentUser(session);

            // Log registration activity
            this.logActivity(newUser.id, 'register', 'Nouvel utilisateur inscrit');

            return {
                success: true,
                user: session,
                message: 'Compte créé avec succès'
            };

        } catch (error) {
            console.error('Registration error:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    static validateRegistration(userData) {
        const errors = [];

        if (!userData.firstName?.trim()) {
            errors.push('Le prénom est requis');
        }

        if (!userData.lastName?.trim()) {
            errors.push('Le nom est requis');
        }

        if (!userData.email?.trim()) {
            errors.push('L\'email est requis');
        } else if (!this.isValidEmail(userData.email)) {
            errors.push('Format d\'email invalide');
        }

        if (!userData.password) {
            errors.push('Le mot de passe est requis');
        } else if (userData.password.length < 6) {
            errors.push('Le mot de passe doit contenir au moins 6 caractères');
        } else if (userData.password !== userData.confirmPassword) {
            errors.push('Les mots de passe ne correspondent pas');
        }

        if (!userData.acceptTerms) {
            errors.push('Vous devez accepter les conditions d\'utilisation');
        }

        return errors;
    }

    static isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    static async logout() {
        const currentUser = Storage.getCurrentUser();
        
        if (currentUser) {
            // Log logout activity
            this.logActivity(currentUser.id, 'logout', 'Déconnexion');
            
            // Clear session
            Storage.clearCurrentUser();
            localStorage.removeItem('userSession');
            sessionStorage.clear();
        }
        
        return { success: true };
    }

    static async updateProfile(userId, updates) {
        try {
            const users = Storage.getUsers();
            const userIndex = users.findIndex(u => u.id === userId);
            
            if (userIndex === -1) {
                throw new Error('Utilisateur non trouvé');
            }

            // Update user data
            const updatedUser = {
                ...users[userIndex],
                ...updates
            };

            // Update name if first or last name changed
            if (updates.firstName || updates.lastName) {
                updatedUser.name = `${updates.firstName || users[userIndex].firstName} ${
                    updates.lastName || users[userIndex].lastName
                }`;
            }

            users[userIndex] = updatedUser;
            Storage.setUsers(users);

            // Update current session if it's the same user
            const currentUser = Storage.getCurrentUser();
            if (currentUser && currentUser.id === userId) {
                Storage.setCurrentUser({
                    ...currentUser,
                    ...updates,
                    name: updatedUser.name
                });
            }

            // Log activity
            this.logActivity(userId, 'profile_update', 'Profil mis à jour');

            return {
                success: true,
                user: updatedUser,
                message: 'Profil mis à jour avec succès'
            };

        } catch (error) {
            console.error('Update profile error:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    static async changePassword(userId, currentPassword, newPassword) {
        try {
            const users = Storage.getUsers();
            const userIndex = users.findIndex(u => u.id === userId);
            
            if (userIndex === -1) {
                throw new Error('Utilisateur non trouvé');
            }

            // Check current password
            if (users[userIndex].password !== currentPassword) {
                throw new Error('Mot de passe actuel incorrect');
            }

            // Validate new password
            if (newPassword.length < 6) {
                throw new Error('Le nouveau mot de passe doit contenir au moins 6 caractères');
            }

            // Update password
            users[userIndex].password = newPassword;
            Storage.setUsers(users);

            // Log activity
            this.logActivity(userId, 'password_change', 'Mot de passe changé');

            return {
                success: true,
                message: 'Mot de passe changé avec succès'
            };

        } catch (error) {
            console.error('Change password error:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    static async forgotPassword(email) {
        try {
            const users = Storage.getUsers();
            const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
            
            if (!user) {
                throw new Error('Aucun compte associé à cet email');
            }

            // In a real application, you would:
            // 1. Generate a reset token
            // 2. Save it with an expiration date
            // 3. Send email with reset link
            // 4. Return success without revealing if email exists (for security)

            // For demo purposes, we'll just log it
            console.log(`Password reset requested for: ${email}`);
            this.logActivity(user.id, 'password_reset', 'Réinitialisation de mot de passe demandée');

            return {
                success: true,
                message: 'Un lien de réinitialisation a été envoyé à votre email'
            };

        } catch (error) {
            console.error('Forgot password error:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    static isAuthenticated() {
        const currentUser = Storage.getCurrentUser();
        return currentUser && currentUser.loggedIn;
    }

    static hasRole(role) {
        const currentUser = Storage.getCurrentUser();
        return currentUser && currentUser.role === role;
    }

    static getCurrentUser() {
        return Storage.getCurrentUser();
    }

    static logActivity(userId, action, description) {
        const activities = Storage.getActivities() || [];
        
        activities.push({
            id: Date.now(),
            userId,
            action,
            description,
            timestamp: new Date().toISOString(),
            ip: '127.0.0.1' // In a real app, get actual IP
        });

        Storage.setActivities(activities);
    }

    static async getRecentActivities(userId, limit = 10) {
        const activities = Storage.getActivities() || [];
        return activities
            .filter(a => a.userId === userId)
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            .slice(0, limit);
    }
}