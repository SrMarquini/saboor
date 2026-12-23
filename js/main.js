// js/main.js
// Obs: As lógicas de Reveal e Scroll da Navbar migraram para js/motion-system.js para melhor performance.

document.addEventListener("DOMContentLoaded", () => {
    if (window.AppLog) window.AppLog.info('Initializing main.js');

    // Fase 2: Atualiza navbar com estado de autenticação
    async function initNavAuth() {
        if (!window.SaborAuth) return;
        const session = await window.SaborAuth.getSession();
        if (!session) return;

        const user = session.user;
        const displayName = user.user_metadata?.name || user.email?.split('@')[0] || 'Conta';

        // Botão de usuário no navbar (ícone de pessoa)
        const userBtn = document.querySelector('a[href="./profile.html"], a[href="./login.html"]');
        if (userBtn) {
            userBtn.href = './profile.html';
            userBtn.setAttribute('title', displayName);
            userBtn.innerHTML = `
                <span class="w-8 h-8 rounded-full bg-accent-primary flex items-center justify-center text-white text-xs font-bold select-none">
                    ${displayName.slice(0, 2).toUpperCase()}
                </span>`;
        }

        // Adiciona botão de logout ao menu mobile se existir
        const mobileMenu = document.getElementById('mobile-menu');
        if (mobileMenu && !mobileMenu.querySelector('.mobile-logout')) {
            const logoutLink = document.createElement('button');
            logoutLink.className = 'mobile-logout mobile-link font-medium text-text-muted opacity-0 translate-y-2 transition-all duration-200 text-left w-full mt-2 pt-4 border-t border-[rgba(240,235,229,0.08)]';
            logoutLink.textContent = 'Sair';
            logoutLink.addEventListener('click', () => window.SaborAuth.signOut());
            mobileMenu.querySelector('nav, div')?.appendChild(logoutLink);
        }
    }
    initNavAuth();

    // P09: Feedback pós-checkout — exibe toast quando redirecionado com ?success=true
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('success') === 'true') {
        // Remove o parâmetro da URL sem recarregar a página
        history.replaceState(null, '', window.location.pathname);

        // Cria e exibe o toast de confirmação
        const toast = document.createElement('div');
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        toast.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:9999;display:flex;align-items:center;gap:12px;background:#1a1a1e;border:1px solid rgba(91,189,138,0.3);color:#f0ebe5;padding:14px 20px;border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,0.4);font-size:0.9rem;font-weight:500;max-width:340px;animation:slideInUp 0.3s ease forwards;';
        toast.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5bbd8a" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>Pedido recebido! Em breve você receberá uma confirmação.';
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.animation = 'slideOutDown 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }, 5000);
    }

    // Mobile Menu Toggle
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileLinks = document.querySelectorAll('.mobile-link');
    let isOpen = false;

    if (mobileBtn && mobileMenu) {
        mobileBtn.addEventListener('click', () => {
            isOpen = !isOpen;
            if (isOpen) {
                mobileMenu.classList.remove('opacity-0', 'pointer-events-none');
                document.body.style.overflow = 'hidden';
                mobileLinks.forEach((l, i) => {
                    l.style.transitionDelay = `${i * 100}ms`;
                    l.classList.add('opacity-100', 'translate-y-0');
                    l.classList.remove('opacity-0', 'translate-y-4');
                });
            } else {
                closeMenu();
            }
        });

        mobileLinks.forEach(link => {
            link.classList.add('transition-all', 'duration-500', 'opacity-0', 'translate-y-4');
            link.addEventListener('click', closeMenu);
        });
    }

    function closeMenu() {
        if (!mobileMenu) return;
        isOpen = false;
        mobileMenu.classList.add('opacity-0', 'pointer-events-none');
        document.body.style.overflow = '';
        mobileLinks.forEach(l => {
            l.classList.remove('opacity-100', 'translate-y-0');
            l.classList.add('opacity-0', 'translate-y-4');
            l.style.transitionDelay = '0ms';
        });
    }

    // Smooth Number Animation foi movida para motion-system.js.

    // Programadas Tiers Logic
    const tierBtns = document.querySelectorAll('.tier-btn');
    const tierContents = document.querySelectorAll('.tier-content');
    const tierIndicator = document.getElementById('tier-indicator');
    const tierPanel = tierContents.length > 0 ? tierContents[0].parentElement : null;

    const getTierPanelBaseHeight = () => {
        if (!tierPanel) return 0;
        const minHeight = window.getComputedStyle(tierPanel).minHeight;
        const px = Number.parseFloat(minHeight);
        return Number.isFinite(px) ? px : 0;
    };

    const positionTierIndicator = (btn) => {
        if (!tierIndicator || !btn) return;
        const parent = tierIndicator.parentElement;
        if (!parent) return;

        const parentRect = parent.getBoundingClientRect();
        const btnRect = btn.getBoundingClientRect();

        tierIndicator.style.left = (btnRect.left - parentRect.left) + 'px';
        tierIndicator.style.width = btnRect.width + 'px';
        tierIndicator.style.transform = 'translateX(0px)';
    };

    const setActiveTier = (btn) => {
        if (!btn) return;

        positionTierIndicator(btn);

        // Update buttons styling
        tierBtns.forEach(b => {
            b.classList.remove('active', 'text-accent-primary');
            b.classList.add('text-text-muted');
        });
        btn.classList.add('active');
        btn.classList.remove('text-text-muted');
        btn.classList.add('text-accent-primary');

        // Update content
        const targetId = btn.getAttribute('data-target');

        tierContents.forEach(content => {
            if (content.id === targetId) {
                content.classList.remove('opacity-0', 'translate-y-8', 'pointer-events-none');
                content.classList.add('opacity-100', 'translate-y-0');
                content.style.zIndex = '10';
            } else {
                content.classList.remove('opacity-100', 'translate-y-0');
                content.classList.add('opacity-0', 'translate-y-8', 'pointer-events-none');
                content.style.zIndex = '0';
            }
        });
    };

    const getActiveTierBtn = () => document.querySelector('.tier-btn.active') || tierBtns[0];

    if (tierBtns.length > 0 && tierIndicator) {
        tierBtns.forEach((btn) => btn.addEventListener('click', () => setActiveTier(btn)));

        // Align indicator and panel on load and keep in sync on resize
        setActiveTier(getActiveTierBtn());

        window.addEventListener('resize', () => {
            const activeBtn = getActiveTierBtn();
            window.requestAnimationFrame(() => {
                positionTierIndicator(activeBtn);
            });
        });

        window.addEventListener('load', () => {
            const activeBtn = getActiveTierBtn();
            window.requestAnimationFrame(() => {
                positionTierIndicator(activeBtn);
            });
        }, { once: true });
    }
    // FAQ Accordion Logic
    const faqToggles = document.querySelectorAll('.faq-toggle');

    if (faqToggles.length > 0) {
        faqToggles.forEach(toggle => {
            toggle.addEventListener('click', () => {
                const content = toggle.nextElementSibling;
                const icon = toggle.querySelector('.faq-icon');
                const parent = toggle.parentElement;

                if (!content || !icon) return;

                // Close others
                document.querySelectorAll('.faq-content').forEach(c => {
                    if (c !== content) {
                        c.style.height = '0px';
                        c.classList.remove('opacity-100');
                        c.classList.add('opacity-0');
                        const otherIcon = c.parentElement.querySelector('.faq-icon');
                        if (otherIcon) otherIcon.style.transform = 'rotate(0deg)';
                    }
                });

                if (content.style.height === '0px' || !content.style.height) {
                    content.style.height = content.scrollHeight + 'px';
                    content.classList.remove('opacity-0');
                    content.classList.add('opacity-100');
                    icon.style.transform = 'rotate(180deg)';
                } else {
                    content.style.height = '0px';
                    content.classList.remove('opacity-100');
                    content.classList.add('opacity-0');
                    icon.style.transform = 'rotate(0deg)';
                }
            });
        });
    }

    // Current Year in Footer
    const yearEl = document.getElementById('year');
    if (yearEl) {
        yearEl.textContent = new Date().getFullYear();
    }

});
