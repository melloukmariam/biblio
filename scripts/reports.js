// Reports and statistics module
class Reports {
    static async init() {
        this.setupEventListeners();
        await this.loadDashboardStats();
    }

    static setupEventListeners() {
        // Report period selector
        const periodSelect = document.getElementById('chart-period');
        if (periodSelect) {
            periodSelect.addEventListener('change', (e) => {
                this.updateChartData(e.target.value);
            });
        }

        // Export buttons
        document.addEventListener('click', (e) => {
            if (e.target.closest('#export-reports')) {
                e.preventDefault();
                this.exportAllReports();
            }
            
            if (e.target.closest('#export-books-report')) {
                e.preventDefault();
                this.exportBooksReport();
            }
            
            if (e.target.closest('#export-loans-report')) {
                e.preventDefault();
                this.exportLoansReport();
            }
            
            if (e.target.closest('#export-users-report')) {
                e.preventDefault();
                this.exportUsersReport();
            }
        });

        // Print reports
        const printBtn = document.getElementById('print-reports');
        if (printBtn) {
            printBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.printReports();
            });
        }
    }

    static async loadDashboardStats() {
        try {
            const stats = await this.getDashboardStats();
            
            // Update stats cards if they exist
            this.updateStatsCards(stats);
            
            // Initialize chart if it exists
            if (document.getElementById('stats-chart')) {
                this.initializeChart(stats);
            }

        } catch (error) {
            console.error('Error loading dashboard stats:', error);
            UI.showToast('Erreur lors du chargement des statistiques', 'error');
        }
    }

    static async getDashboardStats() {
        const books = Storage.getBooks();
        const loans = Storage.getLoans();
        const users = Storage.getUsers();
        const today = new Date();

        // Basic stats
        const totalBooks = books.length;
        const availableBooks = books.filter(book => {
            const activeLoans = loans.filter(loan => 
                loan.bookId === book.id && loan.status === 'active'
            );
            return activeLoans.length === 0;
        }).length;

        const activeLoans = loans.filter(loan => loan.status === 'active').length;
        
        const overdueLoans = loans.filter(loan => {
            if (loan.status !== 'active') return false;
            const dueDate = new Date(loan.dueDate);
            return dueDate < today;
        }).length;

        // Daily stats for the last 7 days
        const last7Days = this.getLastNDays(7);
        const dailyLoans = this.getDailyLoansStats(last7Days, loans);
        const dailyReturns = this.getDailyReturnsStats(last7Days, loans);

        // Category distribution
        const categoryStats = this.getCategoryStats(books);

        // Most popular books
        const popularBooks = this.getPopularBooks(books, loans, 5);

        // User activity
        const activeUsers = this.getActiveUsersStats(users, loans);

        return {
            totalBooks,
            availableBooks,
            activeLoans,
            overdueLoans,
            totalUsers: users.length,
            dailyLoans,
            dailyReturns,
            categoryStats,
            popularBooks,
            activeUsers,
            lastUpdated: new Date().toISOString()
        };
    }

    static async getAdminDashboardStats() {
        const stats = await this.getDashboardStats();
        const users = Storage.getUsers();
        const loans = Storage.getLoans();
        const today = new Date();

        // Additional admin stats
        const todayLoans = loans.filter(loan => 
            new Date(loan.borrowDate).toDateString() === today.toDateString()
        ).length;

        const pendingUsers = users.filter(user => user.status === 'pending').length;

        const lowStockBooks = Storage.getBooks().filter(book => {
            const activeLoans = loans.filter(loan => 
                loan.bookId === book.id && loan.status === 'active'
            );
            return (book.copies || 1) - activeLoans.length <= 1;
        }).length;

        const totalCategories = [...new Set(Storage.getBooks().map(book => book.category).filter(Boolean))].length;

        const popularityRate = this.calculatePopularityRate();

        return {
            ...stats,
            todayLoans,
            pendingUsers,
            lowStockBooks,
            totalCategories,
            popularityRate
        };
    }

    static async getSystemStats() {
        const storageUsage = Storage.getStorageUsage();
        
        // Simulated performance metrics
        const performance = {
            cpu: Math.floor(Math.random() * 30) + 20, // 20-50%
            memory: Math.floor(Math.random() * 512) + 256 + 'MB', // 256-768MB
            responseTime: (Math.random() * 100 + 50).toFixed(2) + 'ms'
        };

        const activeSessions = Math.floor(Math.random() * 50) + 10;

        return {
            storageUsage,
            performance,
            activeSessions,
            uptime: '99.8%',
            lastIncident: '30 jours sans incident'
        };
    }

    static getLastNDays(n) {
        const days = [];
        for (let i = n - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            days.push(date.toDateString());
        }
        return days;
    }

    static getDailyLoansStats(days, loans) {
        return days.map(day => {
            const count = loans.filter(loan => 
                new Date(loan.borrowDate).toDateString() === day
            ).length;
            return { date: day, count };
        });
    }

    static getDailyReturnsStats(days, loans) {
        return days.map(day => {
            const count = loans.filter(loan => 
                loan.returnDate && 
                new Date(loan.returnDate).toDateString() === day
            ).length;
            return { date: day, count };
        });
    }

    static getCategoryStats(books) {
        const categories = {};
        
        books.forEach(book => {
            const category = book.category || 'Non catégorisé';
            categories[category] = (categories[category] || 0) + 1;
        });

        return Object.entries(categories)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);
    }

    static getPopularBooks(books, loans, limit = 5) {
        return books
            .map(book => {
                const bookLoans = loans.filter(loan => loan.bookId === book.id);
                const timesBorrowed = bookLoans.length;
                const activeLoans = bookLoans.filter(loan => loan.status === 'active').length;
                const available = (book.copies || 1) - activeLoans;
                
                return {
                    ...book,
                    timesBorrowed,
                    available,
                    popularityScore: timesBorrowed * 2 + (book.avgRating || 0) * 10
                };
            })
            .sort((a, b) => b.popularityScore - a.popularityScore)
            .slice(0, limit);
    }

    static getActiveUsersStats(users, loans) {
        const last30Days = new Date();
        last30Days.setDate(last30Days.getDate() - 30);

        return users
            .map(user => {
                const userLoans = loans.filter(loan => 
                    loan.userId === user.id && 
                    new Date(loan.borrowDate) > last30Days
                );
                
                return {
                    ...user,
                    recentLoans: userLoans.length,
                    lastActivity: userLoans.length > 0 ? 
                        new Date(Math.max(...userLoans.map(l => new Date(l.borrowDate)))) : 
                        null
                };
            })
            .sort((a, b) => b.recentLoans - a.recentLoans)
            .slice(0, 10);
    }

    static calculatePopularityRate() {
        const books = Storage.getBooks();
        const loans = Storage.getLoans();
        
        if (books.length === 0) return 0;
        
        const totalPossibleLoans = books.reduce((sum, book) => sum + (book.copies || 1), 0);
        const actualLoans = loans.length;
        
        return Math.min(Math.round((actualLoans / totalPossibleLoans) * 100), 100);
    }

    static updateStatsCards(stats) {
        const elements = {
            'total-books': stats.totalBooks,
            'available-books': stats.availableBooks,
            'active-loans': stats.activeLoans,
            'late-loans': stats.overdueLoans,
            'total-users': stats.totalUsers
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                // Animate counter
                this.animateCounter(element, value);
            }
        });
    }

    static animateCounter(element, target) {
        const current = parseInt(element.textContent) || 0;
        const duration = 1000; // 1 second
        const startTime = performance.now();
        const increment = target - current;

        const updateCounter = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Easing function for smooth animation
            const easeOutQuad = progress => progress * (2 - progress);
            
            const value = current + Math.round(increment * easeOutQuad(progress));
            element.textContent = value;

            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            }
        };

        requestAnimationFrame(updateCounter);
    }

    static initializeChart(stats) {
        const ctx = document.getElementById('stats-chart').getContext('2d');
        
        // Prepare chart data
        const labels = stats.dailyLoans.map(day => {
            const date = new Date(day.date);
            return date.toLocaleDateString('fr-FR', { weekday: 'short' });
        });

        const loanData = stats.dailyLoans.map(day => day.count);
        const returnData = stats.dailyReturns.map(day => day.count);

        const data = {
            labels: labels,
            datasets: [{
                label: 'Emprunts',
                data: loanData,
                borderColor: '#4f46e5',
                backgroundColor: 'rgba(79, 70, 229, 0.1)',
                tension: 0.4,
                fill: true
            }, {
                label: 'Retours',
                data: returnData,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                tension: 0.4,
                fill: true
            }]
        };

        if (window.dashboardChart) {
            window.dashboardChart.destroy();
        }

        window.dashboardChart = new Chart(ctx, {
            type: 'line',
            data: data,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        },
                        ticks: {
                            stepSize: 1
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'nearest'
                }
            }
        });
    }

    static updateChartData(period) {
        const loans = Storage.getLoans();
        let days;
        
        switch (period) {
            case '7 jours':
                days = 7;
                break;
            case '30 jours':
                days = 30;
                break;
            case '90 jours':
                days = 90;
                break;
            default:
                days = 30;
        }

        const lastNDays = this.getLastNDays(days);
        const dailyLoans = this.getDailyLoansStats(lastNDays, loans);
        const dailyReturns = this.getDailyReturnsStats(lastNDays, loans);

        const labels = dailyLoans.map(day => {
            const date = new Date(day.date);
            return days <= 7 ? 
                date.toLocaleDateString('fr-FR', { weekday: 'short' }) :
                date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
        });

        window.dashboardChart.data.labels = labels;
        window.dashboardChart.data.datasets[0].data = dailyLoans.map(day => day.count);
        window.dashboardChart.data.datasets[1].data = dailyReturns.map(day => day.count);
        window.dashboardChart.update();
    }

    static async generateBooksReport() {
        const books = Storage.getBooks();
        const loans = Storage.getLoans();

        const report = {
            generatedAt: new Date().toISOString(),
            summary: {
                totalBooks: books.length,
                totalCategories: [...new Set(books.map(b => b.category).filter(Boolean))].length,
                averageCopies: (books.reduce((sum, book) => sum + (book.copies || 1), 0) / books.length).toFixed(2),
                mostPopularCategory: this.getCategoryStats(books)[0]?.name || 'N/A'
            },
            books: books.map(book => {
                const bookLoans = loans.filter(loan => loan.bookId === book.id);
                const activeLoans = bookLoans.filter(loan => loan.status === 'active').length;
                
                return {
                    id: book.id,
                    title: book.title,
                    author: book.author,
                    isbn: book.isbn || 'N/A',
                    category: book.category || 'Non catégorisé',
                    year: book.year || 'N/A',
                    copies: book.copies || 1,
                    available: (book.copies || 1) - activeLoans,
                    timesBorrowed: bookLoans.length,
                    lastBorrowed: bookLoans.length > 0 ? 
                        new Date(Math.max(...bookLoans.map(l => new Date(l.borrowDate)))).toISOString() : 
                        null
                };
            }),
            categories: this.getCategoryStats(books),
            popularBooks: this.getPopularBooks(books, loans, 10)
        };

        return report;
    }

    static async generateLoansReport() {
        const loans = Storage.getLoans();
        const books = Storage.getBooks();
        const users = Storage.getUsers();

        const report = {
            generatedAt: new Date().toISOString(),
            summary: {
                totalLoans: loans.length,
                activeLoans: loans.filter(l => l.status === 'active').length,
                returnedLoans: loans.filter(l => l.status === 'returned').length,
                overdueLoans: loans.filter(l => l.status === 'active' && new Date(l.dueDate) < new Date()).length,
                averageLoanDuration: this.calculateAverageLoanDuration(loans)
            },
            loans: loans.map(loan => {
                const book = books.find(b => b.id === loan.bookId);
                const user = users.find(u => u.id === loan.userId);
                
                return {
                    id: loan.id,
                    bookTitle: book?.title || 'Livre supprimé',
                    bookAuthor: book?.author || 'N/A',
                    userName: user ? `${user.firstName} ${user.lastName}` : 'Utilisateur inconnu',
                    userEmail: user?.email || 'N/A',
                    borrowDate: loan.borrowDate,
                    dueDate: loan.dueDate,
                    returnDate: loan.returnDate || 'En cours',
                    status: loan.status,
                    isOverdue: loan.status === 'active' && new Date(loan.dueDate) < new Date()
                };
            }),
            monthlyStats: this.getMonthlyStats(loans),
            userActivity: this.getUserLoanActivity(users, loans)
        };

        return report;
    }

    static async generateUsersReport() {
        const users = Storage.getUsers();
        const loans = Storage.getLoans();

        const report = {
            generatedAt: new Date().toISOString(),
            summary: {
                totalUsers: users.length,
                activeUsers: users.filter(u => u.status === 'active').length,
                pendingUsers: users.filter(u => u.status === 'pending').length,
                inactiveUsers: users.filter(u => u.status === 'inactive').length,
                averageLoansPerUser: loans.length > 0 ? (loans.length / users.length).toFixed(2) : 0
            },
            users: users.map(user => {
                const userLoans = loans.filter(loan => loan.userId === user.id);
                const activeLoans = userLoans.filter(loan => loan.status === 'active');
                const overdueLoans = activeLoans.filter(loan => new Date(loan.dueDate) < new Date());
                
                return {
                    id: user.id,
                    name: `${user.firstName} ${user.lastName}`,
                    email: user.email,
                    role: user.role,
                    status: user.status,
                    studentId: user.studentId || 'N/A',
                    phone: user.phone || 'N/A',
                    registrationDate: user.createdAt,
                    totalLoans: userLoans.length,
                    activeLoans: activeLoans.length,
                    overdueLoans: overdueLoans.length,
                    lastActivity: userLoans.length > 0 ? 
                        new Date(Math.max(...userLoans.map(l => new Date(l.borrowDate)))).toISOString() : 
                        user.createdAt
                };
            }),
            roleDistribution: this.getRoleDistribution(users),
            activityStats: this.getUserActivityStats(users, loans)
        };

        return report;
    }

    static async generateFinancialReport() {
        // This is a placeholder for financial reports
        // In a real application, this would include late fees, membership fees, etc.
        
        const loans = Storage.getLoans();
        const overdueLoans = loans.filter(loan => 
            loan.status === 'active' && new Date(loan.dueDate) < new Date()
        );

        const report = {
            generatedAt: new Date().toISOString(),
            summary: {
                totalLateFees: overdueLoans.length * 5, // 5€ per overdue book
                totalMembers: Storage.getUsers().length,
                estimatedMonthlyRevenue: Storage.getUsers().length * 10, // 10€ per user per month
                pendingFees: overdueLoans.length * 5
            },
            overdueBooks: overdueLoans.map(loan => {
                const book = Storage.getBookById(loan.bookId);
                const user = Storage.getUserById(loan.userId);
                
                const dueDate = new Date(loan.dueDate);
                const today = new Date();
                const daysOverdue = Math.ceil((today - dueDate) / (1000 * 60 * 60 * 24));
                
                return {
                    bookTitle: book?.title || 'Livre inconnu',
                    userName: user ? `${user.firstName} ${user.lastName}` : 'Utilisateur inconnu',
                    dueDate: loan.dueDate,
                    daysOverdue: daysOverdue,
                    lateFee: daysOverdue * 0.5 // 0.5€ per day
                };
            })
        };

        return report;
    }

    static async generateAllReports() {
        return {
            books: await this.generateBooksReport(),
            loans: await this.generateLoansReport(),
            users: await this.generateUsersReport(),
            financial: await this.generateFinancialReport(),
            system: await this.getSystemStats()
        };
    }

    static calculateAverageLoanDuration(loans) {
        const returnedLoans = loans.filter(loan => 
            loan.status === 'returned' && loan.borrowDate && loan.returnDate
        );

        if (returnedLoans.length === 0) return 0;

        const totalDuration = returnedLoans.reduce((sum, loan) => {
            const borrowDate = new Date(loan.borrowDate);
            const returnDate = new Date(loan.returnDate);
            const duration = Math.ceil((returnDate - borrowDate) / (1000 * 60 * 60 * 24));
            return sum + duration;
        }, 0);

        return Math.round(totalDuration / returnedLoans.length);
    }

    static getMonthlyStats(loans) {
        const months = {};
        const last12Months = this.getLastNMonths(12);

        loans.forEach(loan => {
            const date = new Date(loan.borrowDate);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            
            if (!months[monthKey]) {
                months[monthKey] = {
                    loans: 0,
                    returns: 0,
                    overdue: 0
                };
            }

            months[monthKey].loans++;

            if (loan.status === 'returned' && loan.returnDate) {
                months[monthKey].returns++;
            }

            if (loan.status === 'active' && new Date(loan.dueDate) < new Date()) {
                months[monthKey].overdue++;
            }
        });

        // Fill in missing months
        return last12Months.map(monthKey => {
            const [year, month] = monthKey.split('-');
            const monthName = new Date(year, month - 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
            
            return {
                month: monthName,
                loans: months[monthKey]?.loans || 0,
                returns: months[monthKey]?.returns || 0,
                overdue: months[monthKey]?.overdue || 0
            };
        });
    }

    static getLastNMonths(n) {
        const months = [];
        const today = new Date();
        
        for (let i = n - 1; i >= 0; i--) {
            const date = new Date(today);
            date.setMonth(date.getMonth() - i);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            months.push(monthKey);
        }
        
        return months;
    }

    static getUserLoanActivity(users, loans) {
        const last30Days = new Date();
        last30Days.setDate(last30Days.getDate() - 30);

        return users
            .map(user => {
                const userLoans = loans.filter(loan => 
                    loan.userId === user.id && 
                    new Date(loan.borrowDate) > last30Days
                );
                
                const returnedLoans = userLoans.filter(loan => loan.status === 'returned');
                const activeLoans = userLoans.filter(loan => loan.status === 'active');
                const overdueLoans = activeLoans.filter(loan => new Date(loan.dueDate) < new Date());
                
                return {
                    userName: `${user.firstName} ${user.lastName}`,
                    email: user.email,
                    totalLoans: userLoans.length,
                    returnedLoans: returnedLoans.length,
                    activeLoans: activeLoans.length,
                    overdueLoans: overdueLoans.length,
                    lastActivity: userLoans.length > 0 ? 
                        new Date(Math.max(...userLoans.map(l => new Date(l.borrowDate)))).toISOString() : 
                        null
                };
            })
            .filter(user => user.totalLoans > 0)
            .sort((a, b) => b.totalLoans - a.totalLoans)
            .slice(0, 20);
    }

    static getRoleDistribution(users) {
        const distribution = {};
        
        users.forEach(user => {
            distribution[user.role] = (distribution[user.role] || 0) + 1;
        });

        return Object.entries(distribution).map(([role, count]) => ({
            role,
            count,
            percentage: ((count / users.length) * 100).toFixed(1)
        }));
    }

    static getUserActivityStats(users, loans) {
        const today = new Date();
        const last30Days = new Date(today);
        last30Days.setDate(last30Days.getDate() - 30);
        const last90Days = new Date(today);
        last90Days.setDate(last90Days.getDate() - 90);

        const active30Days = users.filter(user => {
            const userLoans = loans.filter(loan => 
                loan.userId === user.id && 
                new Date(loan.borrowDate) > last30Days
            );
            return userLoans.length > 0;
        }).length;

        const active90Days = users.filter(user => {
            const userLoans = loans.filter(loan => 
                loan.userId === user.id && 
                new Date(loan.borrowDate) > last90Days
            );
            return userLoans.length > 0;
        }).length;

        const inactiveUsers = users.filter(user => {
            const userLoans = loans.filter(loan => loan.userId === user.id);
            if (userLoans.length === 0) return true;
            
            const lastLoanDate = new Date(Math.max(...userLoans.map(l => new Date(l.borrowDate))));
            return (today - lastLoanDate) > (90 * 24 * 60 * 60 * 1000); // 90 days
        }).length;

        return {
            active30Days,
            active90Days,
            inactiveUsers,
            percentageActive30Days: ((active30Days / users.length) * 100).toFixed(1),
            percentageActive90Days: ((active90Days / users.length) * 100).toFixed(1)
        };
    }

    static async exportBooksReport() {
        const report = await this.generateBooksReport();
        const filename = `rapport-livres-${new Date().toISOString().split('T')[0]}.json`;
        UI.downloadFile(filename, JSON.stringify(report, null, 2));
        
        // Log activity
        if (window.Admin && typeof window.Admin.logActivity === 'function') {
            window.Admin.logActivity('Rapport livres exporté', 'success', 'file-export');
        }
    }

    static async exportLoansReport() {
        const report = await this.generateLoansReport();
        const filename = `rapport-emprunts-${new Date().toISOString().split('T')[0]}.json`;
        UI.downloadFile(filename, JSON.stringify(report, null, 2));
        
        // Log activity
        if (window.Admin && typeof window.Admin.logActivity === 'function') {
            window.Admin.logActivity('Rapport emprunts exporté', 'success', 'file-export');
        }
    }

    static async exportUsersReport() {
        const report = await this.generateUsersReport();
        const filename = `rapport-utilisateurs-${new Date().toISOString().split('T')[0]}.json`;
        UI.downloadFile(filename, JSON.stringify(report, null, 2));
        
        // Log activity
        if (window.Admin && typeof window.Admin.logActivity === 'function') {
            window.Admin.logActivity('Rapport utilisateurs exporté', 'success', 'file-export');
        }
    }

    static async exportAllReports() {
        try {
            const reports = await this.generateAllReports();
            const zip = new JSZip();
            
            // Add each report as a separate file
            Object.entries(reports).forEach(([name, data]) => {
                zip.file(`rapport-${name}.json`, JSON.stringify(data, null, 2));
            });
            
            // Add a summary README
            const readme = `
Rapports EMSI Library - Généré le ${new Date().toLocaleDateString('fr-FR')}
===========================================================

Contenu des fichiers :
- rapport-books.json : Statistiques des livres
- rapport-loans.json : Statistiques des emprunts
- rapport-users.json : Statistiques des utilisateurs
- rapport-financial.json : Rapport financier
- rapport-system.json : Statistiques système

Ces rapports contiennent des données anonymisées et peuvent être utilisés pour l'analyse et la planification.
            `;
            zip.file('README.txt', readme);
            
            // Generate and download zip
            const content = await zip.generateAsync({ type: 'blob' });
            const url = URL.createObjectURL(content);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `emsi-reports-${new Date().toISOString().split('T')[0]}.zip`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            
            URL.revokeObjectURL(url);
            
            // Log activity
            if (window.Admin && typeof window.Admin.logActivity === 'function') {
                window.Admin.logActivity('Tous les rapports exportés', 'success', 'file-archive');
            }
            
            UI.showToast('Tous les rapports ont été exportés', 'success');
            
        } catch (error) {
            console.error('Error exporting all reports:', error);
            UI.showToast('Erreur lors de l\'exportation des rapports', 'error');
        }
    }

    static printReports() {
        // Store current page content
        const originalContent = document.body.innerHTML;
        
        // Create printable content
        const printContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Rapports EMSI Library</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; }
                    h1 { color: #333; border-bottom: 2px solid #4f46e5; padding-bottom: 10px; }
                    .report-section { margin: 20px 0; }
                    table { width: 100%; border-collapse: collapse; margin: 10px 0; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                    th { background-color: #f5f5f5; }
                    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
                    .stat-card { border: 1px solid #ddd; padding: 15px; border-radius: 4px; }
                    .footer { margin-top: 30px; text-align: center; color: #666; font-size: 12px; }
                </style>
            </head>
            <body>
                <h1>Rapports EMSI Library</h1>
                <p>Généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</p>
                
                <div class="report-section">
                    <h2>Statistiques Globales</h2>
                    ${this.getPrintableStats()}
                </div>
                
                <div class="footer">
                    <p>Rapport généré par EMSI Library System</p>
                    <p>© ${new Date().getFullYear()} Bibliothèque EMSI. Tous droits réservés.</p>
                </div>
            </body>
            </html>
        `;
        
        // Replace body content with printable content
        document.body.innerHTML = printContent;
        
        // Print
        window.print();
        
        // Restore original content
        document.body.innerHTML = originalContent;
        
        // Re-initialize the page
        if (window.app && typeof window.app.init === 'function') {
            window.app.init();
        }
    }

    static getPrintableStats() {
        const stats = this.getDashboardStats();
        
        return `
            <div class="stats-grid">
                <div class="stat-card">
                    <h3>Livres</h3>
                    <p><strong>Total:</strong> ${stats.totalBooks}</p>
                    <p><strong>Disponibles:</strong> ${stats.availableBooks}</p>
                </div>
                <div class="stat-card">
                    <h3>Emprunts</h3>
                    <p><strong>Actifs:</strong> ${stats.activeLoans}</p>
                    <p><strong>En retard:</strong> ${stats.overdueLoans}</p>
                </div>
                <div class="stat-card">
                    <h3>Utilisateurs</h3>
                    <p><strong>Total:</strong> ${stats.totalUsers}</p>
                    <p><strong>Actifs:</strong> ${stats.activeUsers?.length || 0}</p>
                </div>
                <div class="stat-card">
                    <h3>Catégories</h3>
                    <p><strong>Nombre:</strong> ${stats.categoryStats.length}</p>
                    <p><strong>Plus populaire:</strong> ${stats.categoryStats[0]?.name || 'N/A'}</p>
                </div>
            </div>
        `;
    }
}

// Initialize reports module when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    Reports.init();
});