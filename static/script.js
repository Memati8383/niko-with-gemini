/**
 * Niko AI Chat - JavaScript
 * Main application script for the chat interface
 */

/** Uygulama marka ikonu (tüm sayfalar /static mount ile uyumlu) */
const NIKO_ICON_URL = '/niko-icon.png';

// ============================================================================
// Global State
// ============================================================================

const state = {
    token: localStorage.getItem('token'),
    username: localStorage.getItem('username'),
    currentSessionId: null,
    isGenerating: false,
    abortController: null,
    webSearchEnabled: false,


    models: [],
    selectedModel: null,
    newProfileImage: null,
    profileImage: null
};

// ============================================================================
// DOM Elements
// ============================================================================

const elements = {
    // Sidebar
    sidebar: document.getElementById('sidebar'),
    menuToggle: document.getElementById('menuToggle'),
    newChatBtn: document.getElementById('newChatBtn'),
    historyList: document.getElementById('historyList'),
    clearAllBtn: document.getElementById('clearAllBtn'),
    
    // Chat
    chatMessages: document.getElementById('chatMessages'),
    welcomeMessage: document.getElementById('welcomeMessage'),
    messageInput: document.getElementById('messageInput'),
    sendBtn: document.getElementById('sendBtn'),
    modelSelector: document.getElementById('modelSelector'),
    
    // Search toggles
    webSearchBtn: document.getElementById('webSearchBtn'),

    

    
    // Connection status
    connectionStatus: document.getElementById('connectionStatus'),
    
    // User
    userAvatar: document.getElementById('userAvatar'),
    
    // Profile Modal
    profileModal: document.getElementById('profileModal'),
    profileForm: document.getElementById('profileForm'),
    profilePicInput: document.getElementById('profilePicInput'),
    profilePicPreview: document.getElementById('profilePicPreview'),
    profileUsername: document.getElementById('profileUsername'),
    profileEmail: document.getElementById('profileEmail'),
    profileFullName: document.getElementById('profileFullName'),
    profileError: document.getElementById('profileError'),
    profileSuccess: document.getElementById('profileSuccess'),
    closeProfileBtn: document.getElementById('closeProfileBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    deleteAccBtn: document.getElementById('deleteAccBtn'),
    
    // Confirm Modal
    confirmModal: document.getElementById('confirmModal'),
    confirmIcon: document.getElementById('confirmIcon'),
    confirmTitle: document.getElementById('confirmTitle'),
    confirmDescription: document.getElementById('confirmDescription'),
    confirmCancelBtn: document.getElementById('confirmCancelBtn'),
    confirmOkBtn: document.getElementById('confirmOkBtn'),
    
    // Toast
    toastContainer: document.getElementById('toastContainer')
};

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Scroll chat messages to bottom
 * @param {boolean} smooth - Use smooth scrolling animation
 */
function scrollToBottom(smooth = true) {
    const chatMessages = elements.chatMessages;
    if (chatMessages) {
        chatMessages.scrollTo({
            top: chatMessages.scrollHeight,
            behavior: smooth ? 'smooth' : 'auto'
        });
    }
}

/**
 * Debounce function to limit function calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Get authorization headers for API requests
 * @returns {Object} Headers object with Authorization
 */
function getAuthHeaders() {
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.token}`
    };
}

/**
 * Check if user is authenticated
 * @returns {boolean} True if authenticated
 */
function isAuthenticated() {
    return !!state.token;
}

/**
 * Redirect to login page
 */
function redirectToLogin() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.location.href = '/login.html';
}

/**
 * Handle API errors
 * @param {Response} response - Fetch response object
 */
async function handleApiError(response) {
    if (response.status === 401) {
        showToast('Oturum süresi doldu. Lütfen tekrar giriş yapın.', 'error');
        setTimeout(redirectToLogin, 2000);
        return;
    }
    
    try {
        const data = await response.json();
        showToast(data.error || 'Bir hata oluştu', 'error');
    } catch {
        showToast('Bir hata oluştu', 'error');
    }
}

// ============================================================================
// Model Functions
// ============================================================================

/**
 * Fetch available models from Ollama
 */
async function fetchModels() {
    if (!isAuthenticated()) return;
    
    try {
        const response = await fetch('/models', {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) {
            await handleApiError(response);
            return;
        }
        
        const data = await response.json();
        state.models = data.models || [];
        
        // Update model selector
        renderModelSelector();
        
        // Update connection status
        updateConnectionStatus(state.models.length > 0);
        
    } catch (error) {
        console.error('Error fetching models:', error);
        updateConnectionStatus(false);
        elements.modelSelector.innerHTML = '<option value="">Bağlantı hatası</option>';
    }
}

/**
 * Render model selector options
 */
function renderModelSelector() {
    const selector = elements.modelSelector;
    
    if (state.models.length === 0) {
        selector.innerHTML = '<option value="">Model bulunamadı</option>';
        return;
    }
    
    selector.innerHTML = state.models.map(model => 
        `<option value="${model}">${model}</option>`
    ).join('');
    
    // Set selected model - prefer gemini-2.5-flash as default if available
    const preferredModel = "gemini-2.5-flash";
    if (state.models.includes(preferredModel)) {
        selector.value = preferredModel;
        state.selectedModel = preferredModel;
    } else if (state.selectedModel && state.models.includes(state.selectedModel)) {
        selector.value = state.selectedModel;
    } else {
        state.selectedModel = state.models[0];
        selector.value = state.selectedModel;
    }
}

// ============================================================================
// Sidebar Functions
// ============================================================================

/**
 * Kenar menü düğmesinin görünümünü ve aria-expanded ile senkronize et
 */
function syncSidebarToggleButton() {
    if (!elements.menuToggle || !elements.sidebar) return;
    const open = window.innerWidth <= 768
        ? elements.sidebar.classList.contains('open')
        : !elements.sidebar.classList.contains('collapsed');
    elements.menuToggle.classList.toggle('is-active', open);
    elements.menuToggle.setAttribute('aria-expanded', String(open));
}

/**
 * Toggle sidebar visibility (for mobile)
 */
function toggleSidebar() {
    const sidebar = elements.sidebar;
    
    if (window.innerWidth <= 768) {
        sidebar.classList.toggle('open');
        
        let overlay = document.querySelector('.sidebar-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'sidebar-overlay';
            overlay.addEventListener('click', toggleSidebar);
            document.body.appendChild(overlay);
        }
        const isOpen = sidebar.classList.contains('open');
        overlay.classList.toggle('active', isOpen);
        document.body.style.overflow = isOpen ? 'hidden' : '';
    } else {
        sidebar.classList.toggle('collapsed');
        document.body.style.overflow = '';
    }
    
    syncSidebarToggleButton();
}

/**
 * Start a new chat session
 */
function startNewChat() {
    // Reset current session
    state.currentSessionId = null;
    
    // Clear messages
    elements.chatMessages.innerHTML = '';
    
    // Show welcome message
    elements.welcomeMessage.style.display = 'flex';
    elements.chatMessages.appendChild(elements.welcomeMessage);
    
    // Clear input
    elements.messageInput.value = '';

    
    // Update send button state
    updateSendButtonState();
    
    // Clear draft
    localStorage.removeItem('messageDraft');
    
    // Close sidebar on mobile
    if (window.innerWidth <= 768) {
        elements.sidebar.classList.remove('open');
        const overlay = document.querySelector('.sidebar-overlay');
        if (overlay) overlay.classList.remove('active');
        document.body.style.overflow = '';
        syncSidebarToggleButton();
    }
    
    // Refresh history to update active state
    fetchHistory();
}

// ============================================================================
// Connection Status
// ============================================================================

/**
 * Update connection status indicator
 * @param {boolean} connected - Whether connected to Ollama
 */
let pingIntervalId = null;

async function measurePing() {
    const container = elements.connectionStatus;
    const statusText = container ? container.querySelector('.status-text') : null;
    if (!container || !statusText) return;
    
    try {
        const t0 = performance.now();
        const response = await fetch('/health', { cache: 'no-store' });
        const t1 = performance.now();
        
        if (response.ok) {
            const ping = Math.round(t1 - t0);
            
            // Remove all visual state classes
            container.classList.remove('state-excellent', 'state-good', 'state-slow', 'state-offline');
            
            if (ping < 120) {
                container.classList.add('state-excellent');
            } else if (ping < 300) {
                container.classList.add('state-good');
            } else {
                container.classList.add('state-slow');
            }
            
            statusText.textContent = `${ping} ms`;
        } else {
            setOfflineState();
        }
    } catch (e) {
        setOfflineState();
    }
}

function setOfflineState() {
    const container = elements.connectionStatus;
    const statusText = container ? container.querySelector('.status-text') : null;
    if (!container || !statusText) return;
    
    container.classList.remove('state-excellent', 'state-good', 'state-slow');
    container.classList.add('state-offline');
    statusText.textContent = 'Çevrimdışı';
}

function updateConnectionStatus(connected) {
    if (connected) {
        if (!pingIntervalId) {
            measurePing();
            pingIntervalId = setInterval(measurePing, 10000);
        }
    } else {
        if (pingIntervalId) {
            clearInterval(pingIntervalId);
            pingIntervalId = null;
        }
        setOfflineState();
    }
}

// ============================================================================
// Toast Notifications
// ============================================================================

/**
 * Show a toast notification
 * @param {string} message - Message to display
 * @param {string} type - Toast type: 'success', 'error', 'warning', 'info'
 * @param {number} duration - Duration in milliseconds
 */
function showToast(message, type = 'info', duration = 3000) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const iconPaths = {
        success: '<path d="m4.5 12.5 4.5 4.5L19.5 6.5"/>',
        error: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 8.5 7 7m0-7-7 7"/>',
        warning: '<path d="M12 4.5 2.8 20h18.4L12 4.5Z"/><path d="M12 10v4.5"/><path d="M12 17.5h.01"/>',
        info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.8h.01"/>',
    };

    const icon = document.createElement('span');
    icon.className = 'toast-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${iconPaths[type] || iconPaths.info}</svg>`;

    const text = document.createElement('span');
    text.textContent = message;

    toast.append(icon, text);
    elements.toastContainer.appendChild(toast);
    
    // Remove toast after duration
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

// ============================================================================
// Confirm Modal
// ============================================================================

/**
 * Show confirmation modal
 * @param {string} title - Modal title
 * @param {string} description - Modal description
 * @param {string} icon - Optional icon emoji
 * @returns {Promise<boolean>} Resolves to true if confirmed, false if cancelled
 */
function showConfirmModal(title, description, icon = '') {
    return new Promise((resolve) => {
        elements.confirmTitle.textContent = title;
        elements.confirmDescription.textContent = description;
        
        if (icon === '__app_icon__') {
            elements.confirmIcon.innerHTML = `<img src="${NIKO_ICON_URL}" alt="" class="confirm-modal-app-icon" width="64" height="64" decoding="async">`;
            elements.confirmIcon.style.display = 'block';
        } else if (icon) {
            elements.confirmIcon.innerHTML = '';
            elements.confirmIcon.textContent = icon;
            elements.confirmIcon.style.display = 'block';
        } else {
            elements.confirmIcon.innerHTML = '';
            elements.confirmIcon.style.display = 'none';
        }

        elements.confirmModal.classList.add('active');

        const focusables = [elements.confirmCancelBtn, elements.confirmOkBtn];
        const previouslyFocused = document.activeElement;

        const handleKeydown = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                handleCancel();
                return;
            }
            if (e.key !== 'Tab') return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };

        const handleConfirm = () => {
            cleanup();
            resolve(true);
        };
        
        const handleCancel = () => {
            cleanup();
            resolve(false);
        };
        
        const cleanup = () => {
            elements.confirmModal.classList.remove('active');
            elements.confirmIcon.innerHTML = '';
            document.removeEventListener('keydown', handleKeydown);
            elements.confirmOkBtn.removeEventListener('click', handleConfirm);
            elements.confirmCancelBtn.removeEventListener('click', handleCancel);
            if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
        };
        
        elements.confirmOkBtn.addEventListener('click', handleConfirm);
        elements.confirmCancelBtn.addEventListener('click', handleCancel);
        document.addEventListener('keydown', handleKeydown);
        setTimeout(() => {
            if (elements.confirmModal.classList.contains('active')) {
                elements.confirmCancelBtn.focus();
            }
        }, 50);
    });
}

// ============================================================================
// Image Handling
// ============================================================================



// ============================================================================
// Send Button State
// ============================================================================

/**
 * Update send button enabled/disabled state
 */
function updateSendButtonState() {
    const hasMessage = elements.messageInput.value.trim().length > 0;
    elements.sendBtn.disabled = !hasMessage || state.isGenerating;
}

// ============================================================================
// Initialization
// ============================================================================

/**
 * Initialize the application
 */
async function init() {
    // Check authentication
    if (!isAuthenticated()) {
        redirectToLogin();
        return;
    }
    
    // Set up event listeners
    setupEventListeners();

    syncSidebarToggleButton();
    
    // Load user profile
    loadUserProfile();
    
    // Fetch models
    await fetchModels();
    
    // Fetch history
    await fetchHistory();
    
    // Load draft if exists
    loadDraft();
    
    // Focus input
    elements.messageInput.focus();
}

/**
 * Set up event listeners
 */
function setupEventListeners() {
    // Sidebar toggle
    if (elements.menuToggle) {
        elements.menuToggle.addEventListener('click', toggleSidebar);
    }

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || window.innerWidth > 768) return;
        if (!elements.sidebar.classList.contains('open')) return;
        elements.sidebar.classList.remove('open');
        const overlay = document.querySelector('.sidebar-overlay');
        if (overlay) overlay.classList.remove('active');
        document.body.style.overflow = '';
        syncSidebarToggleButton();
    });
    
    // New chat
    elements.newChatBtn.addEventListener('click', startNewChat);
    
    // Clear all history
    elements.clearAllBtn.addEventListener('click', clearAllHistory);
    
    // Model selector
    elements.modelSelector.addEventListener('change', (e) => {
        state.selectedModel = e.target.value;
    });
    
    // Message input
    elements.messageInput.addEventListener('input', () => {
        updateSendButtonState();
        autoResizeTextarea();
        saveDraft();
    });
    
    elements.messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!elements.sendBtn.disabled) {
                sendMessage();
            }
        }
    });
    
    // Send button
    elements.sendBtn.addEventListener('click', sendMessage);
    
    // Search toggles
    elements.webSearchBtn.addEventListener('click', () => {
        state.webSearchEnabled = !state.webSearchEnabled;
        elements.webSearchBtn.classList.toggle('active', state.webSearchEnabled);
        elements.webSearchBtn.setAttribute('aria-pressed', String(state.webSearchEnabled));
    });

    // Hoş geldin — hızlı öneri düğmeleri
    if (elements.welcomeMessage) {
        elements.welcomeMessage.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-welcome-prompt]');
            if (!btn || !(btn instanceof HTMLElement)) return;
            const text = btn.getAttribute('data-welcome-prompt');
            if (!text) return;
            elements.messageInput.value = text;
            updateSendButtonState();
            autoResizeTextarea();
            elements.messageInput.focus();
        });
    }
    


    
    // Profile
    elements.userAvatar.addEventListener('click', openProfileModal);
    
    // Profile picture upload
    const profilePicWrapper = document.querySelector('.profile-pic-wrapper');
    if (profilePicWrapper) {
        profilePicWrapper.addEventListener('click', () => {
            elements.profilePicInput.click();
        });
    }
    
    elements.profilePicInput.addEventListener('change', handleProfilePicSelect);
    
    elements.closeProfileBtn.addEventListener('click', closeProfileModal);
    elements.profileForm.addEventListener('submit', saveUserProfile);
    elements.logoutBtn.addEventListener('click', logout);
    elements.deleteAccBtn.addEventListener('click', deleteAccount);
    
    // Close modals on overlay click
    elements.profileModal.addEventListener('click', (e) => {
        if (e.target === elements.profileModal) {
            closeProfileModal();
        }
    });
    
    elements.confirmModal.addEventListener('click', (e) => {
        if (e.target === elements.confirmModal) {
            elements.confirmCancelBtn.click();
        }
    });
    

    
    // Handle Window Resize
    window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
            elements.sidebar.classList.remove('open');
            const overlay = document.querySelector('.sidebar-overlay');
            if (overlay) overlay.classList.remove('active');
            document.body.style.overflow = '';
        }
        syncSidebarToggleButton();
    });
    
    // Event delegation for code copy buttons in chat messages
    elements.chatMessages.addEventListener('click', (e) => {
        if (e.target.classList.contains('code-copy-btn')) {
            copyCodeFromButton(e.target);
        }
    });
}

/**
 * Auto-resize textarea based on content
 */
function autoResizeTextarea() {
    const textarea = elements.messageInput;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
}





/**
 * Handle profile picture selection
 * @param {Event} e - Change event
 */
async function handleProfilePicSelect(e) {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    
    try {
        const dataUrl = await resizeImage(file, 400); 
        state.newProfileImage = dataUrl;
        elements.profilePicPreview.src = dataUrl;
    } catch (error) {
        console.error('Error processing profile picture:', error);
        showToast('Profil fotoğrafı işlenirken hata oluştu', 'error');
    }
}



/**
 * Resize image and convert to base64
 * @param {File} file - Image file
 * @returns {Promise<string>} Base64 encoded image
 */
function resizeImage(file, maxSize = 800) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                
                if (width > height && width > maxSize) {
                    height = (height * maxSize) / width;
                    width = maxSize;
                } else if (height > maxSize) {
                    width = (width * maxSize) / height;
                    height = maxSize;
                }
                
                canvas.width = width;
                canvas.height = height;
                
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                
                const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                resolve(dataUrl);
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}



/**
 * Save message draft to localStorage
 */
const saveDraft = debounce(() => {
    const message = elements.messageInput.value;
    if (message.trim()) {
        localStorage.setItem('messageDraft', message);
    } else {
        localStorage.removeItem('messageDraft');
    }
}, 500);

/**
 * Load message draft from localStorage
 */
function loadDraft() {
    const draft = localStorage.getItem('messageDraft');
    if (draft) {
        elements.messageInput.value = draft;
        autoResizeTextarea();
        updateSendButtonState();
    }
}

/**
 * Logout user
 */
async function logout() {
    try {
        await fetch('/logout', {
            method: 'POST',
            headers: getAuthHeaders()
        });
    } catch (error) {
        console.error('Logout error:', error);
    }
    
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('messageDraft');
    window.location.href = '/login.html';
}

// ============================================================================
// Service Worker Registration
// ============================================================================

/**
 * Register the service worker for offline caching
 */
async function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        try {
            const registration = await navigator.serviceWorker.register('/sw.js', {
                scope: '/'
            });
            
            console.log('[App] Service Worker registered:', registration.scope);
            
            // Handle updates
            registration.addEventListener('updatefound', () => {
                const newWorker = registration.installing;
                console.log('[App] Service Worker update found');
                
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        // New service worker available, show update notification
                        showToast('Yeni sürüm mevcut. Sayfayı yenileyiniz.', 'info', 5000);
                    }
                });
            });
            
        } catch (error) {
            console.error('[App] Service Worker registration failed:', error);
        }
    } else {
        console.log('[App] Service Workers not supported');
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    init();
    registerServiceWorker();
});


// ============================================================================
// Messaging Functions
// Requirements: 8.3, 8.4
// ============================================================================

/**
 * Append a message to the chat
 * @param {string} role - 'user' or 'bot'
 * @param {string} content - Message content
 * @param {string[]} images - Optional array of base64 images (for user messages)
 * @returns {HTMLElement} The message element
 */
function appendMessage(role, content) {
    // Hide welcome message
    if (elements.welcomeMessage) {
        elements.welcomeMessage.style.display = 'none';
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    messageDiv.dataset.content = content;
    
    let avatar = role === 'user'
        ? (state.username ? state.username.charAt(0).toUpperCase() : 'K')
        : 'N';
    if (role === 'user' && state.profileImage) {
        avatar = `<img src="${state.profileImage}" alt="${state.username}">`;
    }
    
    messageDiv.innerHTML = `
        <div class="message-avatar-col">
            <div class="message-avatar">${avatar}</div>
            <div class="message-actions">
                <button class="message-action-btn copy-btn" title="Kopyala" aria-label="Mesajı kopyala">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect x="9" y="9" width="11" height="11" rx="2"/>
                        <path d="M5 15V5a2 2 0 0 1 2-2h8"/>
                    </svg>
                </button>
            </div>
        </div>
        <div class="message-content">
            <div class="message-text"></div>
        </div>
    `;
    
    const messageText = messageDiv.querySelector('.message-text');
    
    // Set content
    if (role === 'bot') {
        // For bot messages, we'll update content progressively
        messageText.innerHTML += '';
    } else {
        // For user messages, escape HTML and preserve line breaks
        messageText.innerHTML += escapeHtml(content).replace(/\n/g, '<br>');
    }
    
    // Add copy functionality
    const copyBtn = messageDiv.querySelector('.copy-btn');
    copyBtn.addEventListener('click', (e) => {
        // Ripple efekti
        const ripple = document.createElement('span');
        ripple.classList.add('ripple');
        copyBtn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 500);

        // İkon → ✓ dönüşümü
        const original = copyBtn.innerHTML;
        copyBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg>';
        copyBtn.classList.add('copied');
        setTimeout(() => {
            copyBtn.innerHTML = original;
            copyBtn.classList.remove('copied');
        }, 1800);

        copyToClipboard(messageDiv.dataset.content || '');
    });
    
    elements.chatMessages.appendChild(messageDiv);
    scrollToBottom();
    
    return messageDiv;
}

/**
 * Escape HTML special characters
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Copy text to clipboard
 * @param {string} text - Text to copy
 */
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showToast('Kopyalandı!', 'success');
    } catch (error) {
        console.error('Copy failed:', error);
        showToast('Kopyalama başarısız', 'error');
    }
}

/**
 * Parse and render markdown content with syntax highlighting
 * @param {string} content - Markdown content
 * @returns {string} HTML content
 */
function parseMarkdown(content) {
    // 1. Fenced code blocks are pulled out first so that inline formatting
    //    never touches them; they come back as block-level placeholders.
    const codeBlocks = [];
    const withTokens = content.replace(/```([\w+-]*)[ \t]*\r?\n([\s\S]*?)(?:```|$)/g, (match, lang, code) => {
        const index = codeBlocks.length;
        codeBlocks.push({
            code: code.replace(/\s+$/, ''),
            language: lang || 'plaintext'
        });
        return `\u0000CB${index}\u0000`;
    });

    // 2. Escape everything, then apply inline formatting.
    let html = escapeHtml(withTokens);

    // Inline code is protected before bold/italic so its content stays literal.
    const inlineCode = [];
    html = html.replace(/`([^`\n]+)`/g, (match, code) => {
        const index = inlineCode.length;
        inlineCode.push(code);
        return `\u0000IC${index}\u0000`;
    });

    // Links: only safe schemes are turned into anchors.
    html = html.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (match, label, url) => {
        const safeUrl = /^(https?:\/\/|mailto:|\/|#)/i.test(url) ? url : '#';
        return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });

    html = html.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');

    inlineCode.forEach((code, index) => {
        html = html.replace(`\u0000IC${index}\u0000`, `<code class="inline-code">${code}</code>`);
    });

    // 3. Assemble block-level HTML line by line. This keeps <br> out of
    //    headings, lists and code blocks, which avoids uneven spacing.
    const lines = html.split(/\r?\n/);
    const out = [];
    let paragraph = [];
    let list = null; // { tag: 'ul' | 'ol', items: [] }
    let quote = [];

    const flushParagraph = () => {
        if (paragraph.length) {
            out.push(`<p>${paragraph.join('<br>')}</p>`);
            paragraph = [];
        }
    };
    const flushList = () => {
        if (list && list.items.length) {
            out.push(`<${list.tag}>${list.items.map((item) => `<li>${item}</li>`).join('')}</${list.tag}>`);
        }
        list = null;
    };
    const flushQuote = () => {
        if (quote.length) {
            out.push(`<blockquote>${quote.join('<br>')}</blockquote>`);
            quote = [];
        }
    };
    const flushAll = () => {
        flushParagraph();
        flushList();
        flushQuote();
    };

    lines.forEach((rawLine) => {
        const line = rawLine.trim();
        const codeMatch = line.match(/^\u0000CB(\d+)\u0000$/);

        if (codeMatch) {
            flushAll();
            const block = codeBlocks[Number(codeMatch[1])];
            if (block) {
                const language = block.language;
                const highlighted = highlightCode(escapeHtml(block.code), language);
                out.push(
                    `<pre class="code-block" data-language="${language}" tabindex="0" aria-label="Kod bloğu">` +
                        `<div class="code-block-header"><span class="code-lang">${language || 'kod'}</span>` +
                        `<button class="code-copy-btn" data-code="${encodeURIComponent(block.code)}" title="Kodu Kopyala" aria-label="Kodu kopyala">` +
                        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg><span>Kopyala</span>` +
                        `</button></div>` +
                        `<code class="language-${language}">${highlighted}</code>` +
                    `</pre>`
                );
            }
            return;
        }

        if (!line) {
            flushAll();
            return;
        }

        const heading = line.match(/^(#{1,3})\s+(.+)$/);
        if (heading) {
            flushAll();
            const level = heading[1].length;
            out.push(`<h${level}>${heading[2]}</h${level}>`);
            return;
        }

        const quoteMatch = line.match(/^&gt;\s?(.*)$/);
        if (quoteMatch) {
            flushParagraph();
            flushList();
            quote.push(quoteMatch[1]);
            return;
        }

        const ordered = line.match(/^\d+\.\s+(.+)$/);
        const unordered = line.match(/^[*+-]\s+(.+)$/);
        if (ordered || unordered) {
            flushParagraph();
            flushQuote();
            const tag = ordered ? 'ol' : 'ul';
            if (!list || list.tag !== tag) {
                flushList();
                list = { tag, items: [] };
            }
            list.items.push((ordered || unordered)[1]);
            return;
        }

        flushList();
        flushQuote();
        paragraph.push(line);
    });

    flushAll();
    return out.join('');
}


/**
 * Highlight code using Prism.js if available
 * @param {string} code - Code to highlight
 * @param {string} language - Programming language
 * @returns {string} Highlighted HTML
 */
function highlightCode(code, language) {
    // Map common language aliases
    const languageMap = {
        'js': 'javascript',
        'ts': 'typescript',
        'py': 'python',
        'sh': 'bash',
        'shell': 'bash',
        'html': 'markup',
        'xml': 'markup'
    };
    
    const mappedLang = languageMap[language] || language;
    
    // Use Prism.js if available
    if (typeof Prism !== 'undefined' && Prism.languages[mappedLang]) {
        try {
            return Prism.highlight(code, Prism.languages[mappedLang], mappedLang);
        } catch (e) {
            console.warn('Prism highlighting failed:', e);
            return code;
        }
    }
    
    return code;
}

/**
 * Copy code from code block button
 * @param {HTMLElement} button - The copy button element
 */
function copyCodeFromButton(button) {
    const code = decodeURIComponent(button.dataset.code);
    copyToClipboard(code);
}

/**
 * Send a message to the AI
 */
async function sendMessage() {
    const message = elements.messageInput.value.trim();
    
    if (!message) return;
    if (state.isGenerating) return;
    
    // Clear input
    elements.messageInput.value = '';
    autoResizeTextarea();
    updateSendButtonState();
    localStorage.removeItem('messageDraft');
    
    // Add user message to chat
    appendMessage('user', message);
    
    // Set generating state
    state.isGenerating = true;
    state.abortController = new AbortController();
    
    // Change send button to stop button
    elements.sendBtn.innerHTML = '⬛';
    elements.sendBtn.classList.add('stop-btn');
    elements.sendBtn.disabled = false;
    elements.sendBtn.onclick = stopGeneration;
    
    // Add bot message placeholder with typing indicator
    const botMessage = appendMessage('bot', '');
    botMessage.classList.add('generating');
    const messageText = botMessage.querySelector('.message-text');
    messageText.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';
    
    let fullResponse = '';
    
    try {
        const response = await fetch('/chat', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                message: message,
                session_id: state.currentSessionId,
                model: state.selectedModel,
                web_search: state.webSearchEnabled
            }),
            signal: state.abortController.signal
        });
        
        if (!response.ok) {
            await handleApiError(response);
            messageText.innerHTML = '<span style="color: var(--error);">Bir hata oluştu. Lütfen tekrar deneyin.</span>';
            return;
        }
        
        // Handle streaming response
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        
        // Clear typing indicator
        messageText.innerHTML = '';
        
        while (true) {
            const { done, value } = await reader.read();
            
            if (done) break;
            
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');
            
            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    try {
                        const data = JSON.parse(line.slice(6));
                        
                        if (data.type === 'session_id') {
                            state.currentSessionId = data.session_id;
                        } else if (data.type === 'content') {
                            fullResponse += data.content;
                            messageText.innerHTML = parseMarkdown(fullResponse);
                            botMessage.dataset.content = fullResponse;
                            scrollToBottom();
                        } else if (data.type === 'done') {
                            // Response complete
                            fetchHistory(); // Refresh history
                        }
                    } catch (e) {
                        // Ignore parse errors for incomplete chunks
                    }
                }
            }
        }
        
    } catch (error) {
        if (error.name === 'AbortError') {
            // User stopped generation
            if (fullResponse) {
                messageText.innerHTML = parseMarkdown(fullResponse) + '<br><span style="color: var(--warning);">[Durduruldu]</span>';
            } else {
                messageText.innerHTML = '<span style="color: var(--warning);">Yanıt durduruldu.</span>';
            }
        } else {
            console.error('Chat error:', error);
            messageText.innerHTML = '<span style="color: var(--error);">Bağlantı hatası. Lütfen tekrar deneyin.</span>';
        }
    } finally {
        // Reset state
        state.isGenerating = false;
        state.abortController = null;
        
        // Reset send button
        elements.sendBtn.innerHTML = '➤';
        elements.sendBtn.classList.remove('stop-btn');
        elements.sendBtn.onclick = sendMessage;
        updateSendButtonState();
        
        scrollToBottom();
    }
}

/**
 * Stop the current generation
 */
function stopGeneration() {
    if (state.abortController) {
        state.abortController.abort();
    }
}


// ============================================================================
// History Functions
// Requirements: 8.2
// ============================================================================

/**
 * Fetch chat history from the server
 */
async function fetchHistory() {
    if (!isAuthenticated()) return;
    
    try {
        const response = await fetch('/history', {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) {
            await handleApiError(response);
            return;
        }
        
        const data = await response.json();
        renderHistory(data.sessions || []);
        
    } catch (error) {
        console.error('Error fetching history:', error);
        showToast('Geçmiş yüklenirken hata oluştu', 'error');
    }
}

/**
 * Render history list in sidebar
 * @param {Array} sessions - Array of session objects
 */
function renderHistory(sessions) {
    const historyList = elements.historyList;
    
    if (sessions.length === 0) {
        historyList.innerHTML = '<div class="empty-history">Henüz sohbet geçmişi yok</div>';
        return;
    }
    
    historyList.innerHTML = sessions.map(session => `
        <div class="history-item ${session.id === state.currentSessionId ? 'active' : ''}" data-session-id="${session.id}">
            <span class="history-item-title" title="${escapeHtml(session.title)}">${escapeHtml(session.title)}</span>
            <div class="history-item-actions">
                <button class="history-action-btn export-btn" title="Dışa Aktar" aria-label="Sohbeti dışa aktar" data-session-id="${session.id}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v11M8 10l4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>
                </button>
                <button class="history-action-btn delete-btn" title="Sil" aria-label="Sohbeti sil" data-session-id="${session.id}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/></svg>
                </button>
            </div>
        </div>
    `).join('');
    
    // Add click handlers
    historyList.querySelectorAll('.history-item').forEach(item => {
        item.addEventListener('click', (e) => {
            // Don't trigger if clicking on action buttons
            if (e.target.closest('.history-item-actions')) return;
            
            const sessionId = item.dataset.sessionId;
            loadHistoryItem(sessionId);
        });
    });
    
    // Add export handlers
    historyList.querySelectorAll('.export-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const sessionId = btn.dataset.sessionId;
            exportHistoryItem(sessionId);
        });
    });
    
    // Add delete handlers
    historyList.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const sessionId = btn.dataset.sessionId;
            deleteHistoryItem(sessionId);
        });
    });
}

/**
 * Load a history item and display its messages
 * @param {string} sessionId - Session ID to load
 */
async function loadHistoryItem(sessionId) {
    if (!isAuthenticated()) return;
    
    try {
        const response = await fetch(`/history/${sessionId}`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) {
            await handleApiError(response);
            return;
        }
        
        const session = await response.json();
        
        // Update current session
        state.currentSessionId = sessionId;
        
        // Clear chat messages
        elements.chatMessages.innerHTML = '';
        
        // Hide welcome message
        if (elements.welcomeMessage) {
            elements.welcomeMessage.style.display = 'none';
        }
        
        // Render messages
        for (const msg of session.messages) {
            const messageDiv = appendMessage(msg.role === 'user' ? 'user' : 'bot', msg.content);
            
            // For bot messages, parse markdown
            if (msg.role !== 'user') {
                const messageText = messageDiv.querySelector('.message-text');
                messageText.innerHTML = parseMarkdown(msg.content);
            }
        }
        
        // Update active state in history list
        elements.historyList.querySelectorAll('.history-item').forEach(item => {
            item.classList.toggle('active', item.dataset.sessionId === sessionId);
        });
        
        // Close sidebar on mobile
        if (window.innerWidth <= 768) {
            elements.sidebar.classList.remove('open');
            const overlay = document.querySelector('.sidebar-overlay');
            if (overlay) overlay.classList.remove('active');
            document.body.style.overflow = '';
            syncSidebarToggleButton();
        }
        
        scrollToBottom(false);
        
    } catch (error) {
        console.error('Error loading history item:', error);
        showToast('Sohbet yüklenirken hata oluştu', 'error');
    }
}

/**
 * Delete a history item
 * @param {string} sessionId - Session ID to delete
 */
async function deleteHistoryItem(sessionId) {
    const confirmed = await showConfirmModal(
        'Sohbeti Sil',
        'Bu sohbeti silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.'
    );
    
    if (!confirmed) return;
    
    try {
        const response = await fetch(`/history/${sessionId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (!response.ok) {
            await handleApiError(response);
            return;
        }
        
        showToast('Sohbet silindi', 'success');
        
        // If deleted current session, start new chat
        if (sessionId === state.currentSessionId) {
            startNewChat();
        } else {
            fetchHistory();
        }
        
    } catch (error) {
        console.error('Error deleting history item:', error);
        showToast('Sohbet silinirken hata oluştu', 'error');
    }
}

/**
 * Clear all chat history
 */
async function clearAllHistory() {
    const confirmed = await showConfirmModal(
        'Tüm Geçmişi Temizle',
        'Tüm sohbet geçmişinizi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.'
    );
    
    if (!confirmed) return;
    
    try {
        const response = await fetch('/history', {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (!response.ok) {
            await handleApiError(response);
            return;
        }
        
        const data = await response.json();
        showToast(data.message || 'Tüm geçmiş silindi', 'success');
        
        // Start new chat
        startNewChat();
        
    } catch (error) {
        console.error('Error clearing history:', error);
        showToast('Geçmiş temizlenirken hata oluştu', 'error');
    }
}

/**
 * Export a history item as Markdown
 * @param {string} sessionId - Session ID to export
 */
async function exportHistoryItem(sessionId) {
    if (!isAuthenticated()) return;
    
    try {
        const response = await fetch(`/export/${sessionId}`, {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) {
            await handleApiError(response);
            return;
        }
        
        const markdown = await response.text();
        
        // Create download link
        const blob = new Blob([markdown], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat_${sessionId}.md`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showToast('Sohbet dışa aktarıldı', 'success');
        
    } catch (error) {
        console.error('Error exporting history item:', error);
        showToast('Dışa aktarma başarısız', 'error');
    }
}


// ============================================================================
// Profile Functions
// Requirements: 2.6, 2.7
// ============================================================================

/**
 * Build a monogram avatar (data URL) for users without a profile photo
 * @param {string} initial - Single letter shown in the avatar
 * @returns {string} Data URL
 */
function monogramAvatar(initial) {
    const letter = /^[\p{L}\p{N}]$/u.test(initial) ? initial : 'N';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140"><rect width="140" height="140" fill="#e4e8f8"/><text x="70" y="74" text-anchor="middle" dominant-baseline="middle" font-family="Bricolage Grotesque, Segoe UI, sans-serif" font-size="60" font-weight="700" fill="#2145d8">${letter}</text></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * Load user profile from the server
 */
async function loadUserProfile() {
    if (!isAuthenticated()) return;
    
    try {
        const response = await fetch('/me', {
            headers: getAuthHeaders()
        });
        
        if (!response.ok) {
            if (response.status === 401) {
                redirectToLogin();
                return;
            }
            await handleApiError(response);
            return;
        }
        
        const profile = await response.json();
        
        // Update state
        state.username = profile.username;
        state.profileImage = profile.profile_image;
        localStorage.setItem('username', profile.username);
        
        // Update avatar
        if (profile.profile_image) {
            elements.userAvatar.innerHTML = `<img src="${profile.profile_image}" class="nav-profile-pic" alt="${profile.username}">`;
            elements.profilePicPreview.src = profile.profile_image;
        } else {
            const initial = profile.username.charAt(0).toUpperCase();
            elements.userAvatar.innerHTML = initial;
            elements.userAvatar.title = profile.username;
            elements.profilePicPreview.src = monogramAvatar(initial);
        }
        
        // Update profile form
        elements.profileUsername.value = profile.username;
        elements.profileEmail.value = profile.email || '';
        elements.profileFullName.value = profile.full_name || '';
        
        // Show admin panel link if user is admin
        const adminPanelSection = document.getElementById('adminPanelSection');
        if (adminPanelSection && profile.is_admin) {
            adminPanelSection.style.display = 'block';
        }
        
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

/**
 * Save user profile to the server
 * @param {Event} e - Form submit event
 */
async function saveUserProfile(e) {
    e.preventDefault();
    
    // Hide previous messages
    hideProfileMessages();
    
    const email = elements.profileEmail.value.trim();
    const fullName = elements.profileFullName.value.trim();
    
    try {
        const response = await fetch('/me', {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                email: email || null,
                full_name: fullName || null,
                profile_image: state.newProfileImage || null
            })
        });
        
        if (!response.ok) {
            const data = await response.json();
            showProfileError(data.error || data.detail || 'Profil güncellenemedi');
            return;
        }
        
        showProfileSuccess('Profil güncellendi');
        
        // Reload profile to get updated data
        await loadUserProfile();
        
        // Close modal after success
        setTimeout(closeProfileModal, 1500);
        
    } catch (error) {
        console.error('Error saving profile:', error);
        showProfileError('Bağlantı hatası');
    }
}

/**
 * Show profile error message
 * @param {string} message - Error message
 */
function showProfileError(message) {
    elements.profileError.textContent = message;
    elements.profileError.style.display = 'block';
    elements.profileSuccess.style.display = 'none';
}

/**
 * Show profile success message
 * @param {string} message - Success message
 */
function showProfileSuccess(message) {
    elements.profileSuccess.textContent = message;
    elements.profileSuccess.style.display = 'block';
    elements.profileError.style.display = 'none';
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
        elements.profileSuccess.style.display = 'none';
    }, 3000);
}

/**
 * Hide profile messages
 */
function hideProfileMessages() {
    elements.profileError.style.display = 'none';
    elements.profileSuccess.style.display = 'none';
}

/**
 * Delete current user account
 */
async function deleteAccount() {
    const confirmed = await showConfirmModal(
        'Hesabımı Sil',
        'Hesabınızı silmek istediğinizden emin misiniz? Hesabınız 30 gün boyunca askıya alınacak ve bu süre sonunda kalıcı olarak silinecektir. 30 gün içinde tekrar giriş yaparak işlemi iptal edebilirsiniz.',
        '__app_icon__'
    );
    
    if (!confirmed) return;
    
    try {
        const response = await fetch('/me', {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToast('Hesabınız silme için işaretlendi. 30 gün vaktiniz var.', 'info', 5000);
            setTimeout(() => {
                localStorage.clear();
                window.location.href = '/login.html';
            }, 3000);
        } else {
            showToast(data.error || 'İşlem başarısız', 'error');
        }
    } catch (error) {
        console.error('Delete account error:', error);
        showToast('Bağlantı hatası', 'error');
    }
}

let profileReturnFocus = null;

/**
 * Open profile modal
 */
function openProfileModal() {
    hideProfileMessages();
    profileReturnFocus = document.activeElement;
    elements.profileModal.classList.add('active');
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleProfileKeydown);
    setTimeout(() => {
        if (elements.closeProfileBtn && elements.profileModal.classList.contains('active')) {
            elements.closeProfileBtn.focus();
        }
    }, 50);
}

/**
 * Close profile modal
 */
function closeProfileModal() {
    elements.profileModal.classList.remove('active');
    document.body.style.overflow = '';
    document.removeEventListener('keydown', handleProfileKeydown);
    if (profileReturnFocus && profileReturnFocus.focus) profileReturnFocus.focus();
}

function handleProfileKeydown(e) {
    if (e.key === 'Escape') {
        e.preventDefault();
        closeProfileModal();
        return;
    }
    if (e.key !== 'Tab') return;

    const nodes = elements.profileModal.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const list = Array.prototype.filter.call(nodes, (el) => el.offsetParent !== null);
    if (!list.length) return;

    const first = list[0];
    const last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
    }
}

// Social Media FAB Logic (Draggable + Animated)
document.addEventListener('DOMContentLoaded', () => {
    const fabToggle = document.getElementById('socialFabToggle');
    const fabContainer = document.getElementById('socialFabContainer');

    if (!fabToggle || !fabContainer) return;

    // ── Pozisyon yükle ──────────────────────────────────────────
    const savedPos = JSON.parse(localStorage.getItem('fabPosition') || 'null');
    if (savedPos) {
        fabContainer.style.bottom = 'auto';
        fabContainer.style.right  = 'auto';
        fabContainer.style.top    = savedPos.top  + 'px';
        fabContainer.style.left   = savedPos.left + 'px';
        if (savedPos.isLeft) fabContainer.classList.add('snapped-left');
    }

    // ── Sürükleme ───────────────────────────────────────────────
    let isDragging = false;
    let dragMoved   = false;
    let startX, startY, startLeft, startTop;
    let dragTimeout;

    function getContainerRect() {
        return fabContainer.getBoundingClientRect();
    }

    function startDrag(clientX, clientY) {
        const rect = getContainerRect();
        startX    = clientX;
        startY    = clientY;
        startLeft = rect.left;
        startTop  = rect.top;

        isDragging = true;
        dragMoved  = false;

        fabContainer.style.transition = 'none';
        fabContainer.style.bottom     = 'auto';
        fabContainer.style.right      = 'auto';
        fabContainer.style.top        = startTop + 'px';
        fabContainer.style.left       = startLeft + 'px';
        fabContainer.classList.add('dragging');
    }

    function moveDrag(clientX, clientY) {
        if (!isDragging) return;
        const dx = clientX - startX;
        const dy = clientY - startY;

        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragMoved = true;

        const rect  = fabContainer.getBoundingClientRect();
        const maxX  = window.innerWidth  - rect.width;
        const maxY  = window.innerHeight - rect.height;

        const newLeft = Math.min(Math.max(startLeft + dx, 0), maxX);
        const newTop  = Math.min(Math.max(startTop  + dy, 0), maxY);

        fabContainer.style.left = newLeft + 'px';
        fabContainer.style.top  = newTop  + 'px';
    }

    function endDrag() {
        if (!isDragging) return;
        isDragging = false;
        fabContainer.classList.remove('dragging');

        // Yumuşak snap animasyonu
        fabContainer.style.transition = 'left 0.45s cubic-bezier(0.16, 1, 0.3, 1), top 0.45s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.3s ease';

        const rect   = fabContainer.getBoundingClientRect();
        const midX   = rect.left + rect.width / 2;
        const margin = 16;
        const isLeft = midX < window.innerWidth / 2;
        const snapLeft = isLeft
            ? margin
            : window.innerWidth - rect.width - margin;

        // snapped-left class'ını güncelle (tooltip ve açılış yönü için)
        fabContainer.classList.toggle('snapped-left', isLeft);

        fabContainer.style.left = snapLeft + 'px';

        // Snap bittikten sonra transition'ı temizle ve kaydet
        setTimeout(() => {
            fabContainer.style.transition = '';
            const finalRect = fabContainer.getBoundingClientRect();
            localStorage.setItem('fabPosition', JSON.stringify({ top: finalRect.top, left: finalRect.left, isLeft }));
        }, 460);
    }

    // Mouse events
    fabToggle.addEventListener('mousedown', (e) => {
        dragTimeout = setTimeout(() => startDrag(e.clientX, e.clientY), 150);
    });

    document.addEventListener('mousemove', (e) => {
        if (isDragging) moveDrag(e.clientX, e.clientY);
    });

    document.addEventListener('mouseup', () => {
        clearTimeout(dragTimeout);
        if (isDragging) { endDrag(); return; }
    });

    // Touch events
    fabToggle.addEventListener('touchstart', (e) => {
        const t = e.touches[0];
        dragTimeout = setTimeout(() => startDrag(t.clientX, t.clientY), 150);
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        e.preventDefault(); // Sürükleme sırasında sayfanın kaymasını engelle
        const t = e.touches[0];
        moveDrag(t.clientX, t.clientY);
    }, { passive: false });

    document.addEventListener('touchend', () => {
        clearTimeout(dragTimeout);
        if (isDragging) endDrag();
    });

    document.addEventListener('touchcancel', () => {
        clearTimeout(dragTimeout);
        if (isDragging) endDrag();
    });

    // ── Toggle (sadece tıklama, sürükleme değil) ────────────────
    fabToggle.addEventListener('click', () => {
        if (dragMoved) { dragMoved = false; return; }
        const isActive = fabContainer.classList.toggle('active');
        fabToggle.classList.toggle('active', isActive);
        fabToggle.setAttribute('aria-expanded', String(isActive));

        // Staggered animasyon için her butona delay ver
        const btns = fabContainer.querySelectorAll('.social-btn');
        btns.forEach((btn, i) => {
            btn.style.transitionDelay = isActive
                ? (i * 60) + 'ms'
                : ((btns.length - 1 - i) * 40) + 'ms';
        });
    });

    // Dışarı tıklayınca kapat
    document.addEventListener('click', (e) => {
        if (!fabContainer.contains(e.target) && fabContainer.classList.contains('active')) {
            fabContainer.classList.remove('active');
            fabToggle.classList.remove('active');
            fabToggle.setAttribute('aria-expanded', 'false');
            fabContainer.querySelectorAll('.social-btn').forEach(btn => {
                btn.style.transitionDelay = '';
            });
        }
    });

    // Pencere boyutu değişince sınırlar içinde tut
    window.addEventListener('resize', () => {
        const rect  = fabContainer.getBoundingClientRect();
        const maxX  = window.innerWidth  - rect.width  - 16;
        const maxY  = window.innerHeight - rect.height - 16;
        if (rect.left > maxX) fabContainer.style.left = maxX + 'px';
        if (rect.top  > maxY) fabContainer.style.top  = maxY + 'px';
    });
});