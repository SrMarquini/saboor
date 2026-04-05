// js/main.js
// Obs: As lógicas de Reveal e Scroll da Navbar migraram para js/motion-system.js para melhor performance.

document.addEventListener("DOMContentLoaded", () => {
    if (window.AppLog) window.AppLog.info('Initializing main.js');
    const uiLayer = window.SaborUI;
    const MOBILE_MENU_LAYER = 'mobile-menu';

    const getAccountLinks = () => Array.from(document.querySelectorAll('a[aria-label="Conta"], #auth-link'));
    const getMobileLinks = () => Array.from(document.querySelectorAll('.mobile-link'));
    let isOpen = false;

    function rememberAccountDefaults(link) {
        if (!link) return;
        if (!link.dataset.authDefaultHref) link.dataset.authDefaultHref = link.getAttribute('href') || './login.html';
        if (!link.dataset.authDefaultTitle) link.dataset.authDefaultTitle = link.getAttribute('title') || 'Conta';
        if (!link.dataset.authDefaultHtml) link.dataset.authDefaultHtml = link.innerHTML.trim();
    }

    function resetAccountLinks() {
        getAccountLinks().forEach((link) => {
            rememberAccountDefaults(link);
            link.setAttribute('href', link.dataset.authDefaultHref || './login.html');
            link.setAttribute('title', link.dataset.authDefaultTitle || 'Conta');
            link.innerHTML = link.dataset.authDefaultHtml || link.innerHTML;
        });
    }

    function buildAvatarMarkup(initials) {
        return `
            <span class="w-8 h-8 rounded-full bg-accent-primary flex items-center justify-center text-white text-xs font-bold select-none">
                ${initials}
            </span>`;
    }

    async function fetchCurrentProfile(session) {
        if (!session?.user?.id) return null;

        try {
            if (window.SaborProfiles?.getProfile) {
                return await window.SaborProfiles.getProfile();
            }

            if (window.supabaseClient) {
                const { data } = await window.supabaseClient
                    .from('profiles')
                    .select('full_name, role')
                    .eq('id', session.user.id)
                    .maybeSingle();
                return data || null;
            }
        } catch (error) {
            console.warn('[Main] Falha ao carregar perfil da navbar:', error);
        }

        return null;
    }

    async function syncPublicAuthState() {
        const mobileMenu = document.getElementById('mobile-menu');

        if (!window.SaborAuth) {
            resetAccountLinks();
            mobileMenu?.querySelectorAll('.mobile-logout').forEach((node) => node.remove());
            return;
        }

        let session = null;
        try {
            session = await window.SaborAuth.getSession();
        } catch (error) {
            console.warn('[Main] Falha ao ler sessao:', error);
        }

        if (!session) {
            resetAccountLinks();
            mobileMenu?.querySelectorAll('.mobile-logout').forEach((node) => node.remove());
            return;
        }

        const profile = await fetchCurrentProfile(session);
        const displayName = profile?.full_name || session.user.user_metadata?.name || session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'Conta';
        const initials = displayName
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0])
            .join('')
            .toUpperCase()
            .slice(0, 2) || 'CO';
        const isAdmin = profile?.role === 'admin';
        const destination = isAdmin ? './admin.html' : './profile.html';
  const title = isAdmin ? `Painel administrativo de ${displayName}` : displayName;

        if (!isAdmin && window.SaborSubscriptions?.syncProgrammedOrders && window.SaborOrders?.insertProgrammedOrder) {
            try {
                await window.SaborSubscriptions.syncProgrammedOrders();
            } catch (error) {
                console.warn('[Main] Falha ao sincronizar Programadas:', error);
            }
        }

        getAccountLinks().forEach((link) => {
            rememberAccountDefaults(link);
            link.setAttribute('href', destination);
            link.setAttribute('title', title);
            link.innerHTML = buildAvatarMarkup(initials);
        });

        if (!mobileMenu) return;

        mobileMenu.querySelectorAll('.mobile-logout').forEach((node) => node.remove());
        const logoutButton = document.createElement('button');
        logoutButton.type = 'button';
        logoutButton.className = 'mobile-logout mobile-link font-medium text-text-muted opacity-0 translate-y-4 transition-all duration-500 text-left w-full max-w-[240px] mt-6 pt-4 border-t border-[rgba(240,235,229,0.08)]';
        logoutButton.textContent = 'Sair';
        logoutButton.addEventListener('click', async () => {
            closeMenu();
            await window.SaborAuth.signOut('./login.html');
        });
        mobileMenu.appendChild(logoutButton);
    }

    // Shim antigo mantido so para nao reabrir contratos nesta etapa.
    // Shim antigo mantido so para nao reabrir contratos nesta etapa.
    async function deprecatedNavAuthShim() {
        return undefined;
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
    syncPublicAuthState();
    window.SaborAuth?.onAuthChange?.(() => {
        syncPublicAuthState();
    });

    // Feedback exibido ao voltar do checkout demonstrativo.
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('success') === 'true') {
        // Remove o parâmetro da URL sem recarregar a página
        history.replaceState(null, '', window.location.pathname);

        // Cria e exibe o toast de confirmação
        const toast = document.createElement('div');
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        toast.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:9999;display:flex;align-items:center;gap:12px;background:#1a1a1e;border:1px solid rgba(91,189,138,0.3);color:#f0ebe5;padding:14px 20px;border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,0.4);font-size:0.9rem;font-weight:500;max-width:340px;animation:slideInUp 0.3s ease forwards;';
        toast.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5bbd8a" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>Pedido registrado com sucesso. A confirmação neste ambiente é apenas demonstrativa.';
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.animation = 'slideOutDown 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }, 5000);
    }

    // Mobile Menu Toggle
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');

    function closeMenu() {
        if (!mobileMenu || (!isOpen && mobileMenu.classList.contains('pointer-events-none'))) return;

        isOpen = false;
        mobileMenu.classList.add('opacity-0', 'pointer-events-none');
        mobileMenu.setAttribute('aria-hidden', 'true');
        if (mobileBtn) mobileBtn.setAttribute('aria-expanded', 'false');

        if (uiLayer) uiLayer.unlockScroll(MOBILE_MENU_LAYER);
        else document.body.style.overflow = '';

        getMobileLinks().forEach((l) => {
            l.classList.remove('opacity-100', 'translate-y-0');
            l.classList.add('opacity-0', 'translate-y-4');
            l.style.transitionDelay = '0ms';
        });
    }

    if (mobileBtn && mobileMenu) {
        mobileBtn.setAttribute('aria-expanded', 'false');
        mobileMenu.setAttribute('aria-hidden', 'true');
        mobileMenu.style.overscrollBehavior = 'contain';

        mobileBtn.addEventListener('click', () => {
            if (isOpen) {
                closeMenu();
                return;
            }

            if (uiLayer) uiLayer.announceLayerWillOpen(MOBILE_MENU_LAYER);

            isOpen = true;
            mobileMenu.classList.remove('opacity-0', 'pointer-events-none');
            mobileMenu.setAttribute('aria-hidden', 'false');
            mobileBtn.setAttribute('aria-expanded', 'true');

            if (uiLayer) uiLayer.lockScroll(MOBILE_MENU_LAYER);
            else document.body.style.overflow = 'hidden';

            getMobileLinks().forEach((l, i) => {
                l.style.transitionDelay = `${i * 100}ms`;
                l.classList.add('opacity-100', 'translate-y-0');
                l.classList.remove('opacity-0', 'translate-y-4');
            });
        });

        getMobileLinks().forEach(link => {
            link.classList.add('transition-all', 'duration-500', 'opacity-0', 'translate-y-4');
            if (!link.dataset.boundMobileClose) {
                link.dataset.boundMobileClose = 'true';
                link.addEventListener('click', closeMenu);
            }
        });

        document.addEventListener('ui:layer-will-open', (event) => {
            if (event.detail?.layer !== MOBILE_MENU_LAYER) {
                closeMenu();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                closeMenu();
            }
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
