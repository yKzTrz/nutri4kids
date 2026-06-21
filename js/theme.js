/**
 * THEME.JS — Modo claro / escuro
 */

const THEME_KEY   = 'nutri4kids-theme';
const DARK_CLASS  = 'dark-mode';

function applyTheme(dark) {
    // Site fixado no modo claro
    document.body.classList.remove(DARK_CLASS);
}

function toggleTheme() {
    // Função desativada
}

function initTheme() {
    applyTheme(false);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTheme);
} else {
    initTheme();
}
