export default class Storage {
    static sauvegarder(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('Erreur de sauvegarde:', error);
            return false;
        }
    }

    static charger(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Erreur de chargement:', error);
            return null;
        }
    }

    static supprimer(key) {
        localStorage.removeItem(key);
    }

    static vider() {
        localStorage.clear();
    }

    static getEspaceUtilise() {
        let total = 0;
        for (let key in localStorage) {
            if (localStorage.hasOwnProperty(key)) {
                total += localStorage[key].length * 2; // UTF-16
            }
        }
        return (total / 1024 / 1024).toFixed(2) + ' MB';
    }
}