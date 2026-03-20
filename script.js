// Password Manager Application

class PasswordManager {
    constructor() {
        this.passwords = [];
        this.deferredPrompt = null;
        this.init();
    }

    init() {
        this.loadFromStorage();
        this.setupEventListeners();
        this.setupInstallPrompt();
        this.registerServiceWorker();
        this.renderPasswords();
    }

    setupEventListeners() {
        // Form submission
        document.getElementById('passwordForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addPassword();
        });

        // Toggle new password visibility
        document.getElementById('toggleNewPassword').addEventListener('click', () => {
            this.togglePasswordVisibility('password', 'toggleNewPassword');
        });

        // Install prompt close button
        document.getElementById('closePrompt').addEventListener('click', () => {
            document.getElementById('installPrompt').classList.add('hidden');
        });
    }

    setupInstallPrompt() {
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            
            // Show install prompt after 30 seconds
            setTimeout(() => {
                document.getElementById('installPrompt').classList.remove('hidden');
            }, 30000);
        });

        document.getElementById('installBtn').addEventListener('click', () => {
            this.showInstallPrompt();
        });

        window.addEventListener('appinstalled', () => {
            this.deferredPrompt = null;
            document.getElementById('installPrompt').classList.add('hidden');
            console.log('App installed successfully');
        });
    }

    async showInstallPrompt() {
        if (!this.deferredPrompt) return;
        
        this.deferredPrompt.prompt();
        const { outcome } = await this.deferredPrompt.userChoice;
        console.log(`User response to install prompt: ${outcome}`);
        this.deferredPrompt = null;
        document.getElementById('installPrompt').classList.add('hidden');
    }

    async registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                const registration = await navigator.serviceWorker.register('/service-worker.js');
                console.log('Service Worker registered with scope:', registration.scope);
            } catch (error) {
                console.error('Service Worker registration failed:', error);
            }
        }
    }

    loadFromStorage() {
        try {
            const stored = localStorage.getItem('passwords');
            this.passwords = stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Error loading from storage:', error);
            this.passwords = [];
        }
    }

    saveToStorage() {
        try {
            localStorage.setItem('passwords', JSON.stringify(this.passwords));
        } catch (error) {
            console.error('Error saving to storage:', error);
            alert('Failed to save password. Storage quota might be exceeded.');
        }
    }

    validateInputs(website, username, password) {
        const errors = [];
        
        if (!website || website.trim() === '') {
            errors.push('Website name is required');
        }
        
        if (!username || username.trim() === '') {
            errors.push('Username is required');
        }
        
        if (!password || password.trim() === '') {
            errors.push('Password is required');
        }
        
        return errors;
    }

    showErrors(errors) {
        // Clear previous errors
        document.querySelectorAll('.error-message').forEach(el => el.remove());
        document.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
        
        // Show new errors
        errors.forEach(error => {
            if (error.includes('Website')) {
                const websiteInput = document.getElementById('website');
                websiteInput.classList.add('error');
                this.showErrorForField(websiteInput, error);
            } else if (error.includes('Username')) {
                const usernameInput = document.getElementById('username');
                usernameInput.classList.add('error');
                this.showErrorForField(usernameInput, error);
            } else if (error.includes('Password')) {
                const passwordInput = document.getElementById('password');
                passwordInput.classList.add('error');
                this.showErrorForField(passwordInput, error);
            }
        });
    }

    showErrorForField(field, message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        field.parentNode.appendChild(errorDiv);
    }

    addPassword() {
        const website = document.getElementById('website').value.trim();
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value.trim();

        // Validate inputs
        const errors = this.validateInputs(website, username, password);
        
        if (errors.length > 0) {
            this.showErrors(errors);
            return;
        }

        // Clear any existing errors
        document.querySelectorAll('.error-message').forEach(el => el.remove());
        document.querySelectorAll('.error').forEach(el => el.classList.remove('error'));

        // Create new password entry
        const newPassword = {
            id: Date.now().toString(),
            website,
            username,
            password,
            createdAt: new Date().toISOString()
        };

        this.passwords.push(newPassword);
        this.saveToStorage();
        this.renderPasswords();

        // Clear form
        document.getElementById('passwordForm').reset();
    }

    deletePassword(id) {
        if (confirm('Are you sure you want to delete this password?')) {
            this.passwords = this.passwords.filter(p => p.id !== id);
            this.saveToStorage();
            this.renderPasswords();
        }
    }

    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            alert('Copied to clipboard!');
        }).catch(err => {
            console.error('Failed to copy:', err);
            alert('Failed to copy to clipboard');
        });
    }

    togglePasswordVisibility(inputId, buttonId) {
        const input = document.getElementById(inputId);
        const button = document.getElementById(buttonId);
        
        if (input.type === 'password') {
            input.type = 'text';
            button.textContent = '🔒';
        } else {
            input.type = 'password';
            button.textContent = '👁️';
        }
    }

    toggleCardPassword(cardId) {
        const passwordSpan = document.getElementById(`password-${cardId}`);
        const toggleBtn = document.getElementById(`toggle-${cardId}`);
        
        if (passwordSpan.classList.contains('hidden-password')) {
            passwordSpan.classList.remove('hidden-password');
            passwordSpan.textContent = passwordSpan.dataset.password;
            toggleBtn.textContent = '🔒 Hide';
        } else {
            passwordSpan.classList.add('hidden-password');
            passwordSpan.dataset.password = passwordSpan.textContent;
            passwordSpan.textContent = '••••••••';
            toggleBtn.textContent = '👁️ Show';
        }
    }

    renderPasswords() {
        const container = document.getElementById('passwordsList');
        
        if (this.passwords.length === 0) {
            container.innerHTML = '<div class="empty-state">No passwords saved yet. Add your first password above!</div>';
            return;
        }

        // Sort by most recent first
        const sortedPasswords = [...this.passwords].sort((a, b) => 
            new Date(b.createdAt) - new Date(a.createdAt)
        );

        container.innerHTML = sortedPasswords.map(password => `
            <div class="password-card" data-id="${password.id}">
                <h3>${this.escapeHtml(password.website)}</h3>
                <div class="password-detail">
                    <strong>Username:</strong>
                    <span>${this.escapeHtml(password.username)}</span>
                </div>
                <div class="password-detail">
                    <strong>Password:</strong>
                    <div class="password-value">
                        <span id="password-${password.id}" class="hidden-password" data-password="${this.escapeHtml(password.password)}">••••••••</span>
                    </div>
                </div>
                <div class="card-actions">
                    <button class="btn-icon toggle" id="toggle-${password.id}" onclick="passwordManager.toggleCardPassword('${password.id}')">
                        👁️ Show
                    </button>
                    <button class="btn-icon copy" onclick="passwordManager.copyToClipboard('${this.escapeHtml(password.password)}')">
                        📋 Copy
                    </button>
                    <button class="btn-icon delete" onclick="passwordManager.deletePassword('${password.id}')">
                        🗑️ Delete
                    </button>
                </div>
            </div>
        `).join('');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the application
const passwordManager = new PasswordManager();

// Make it globally accessible for onclick handlers
window.passwordManager = passwordManager;