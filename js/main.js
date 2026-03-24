// js/main.js
// Obs: As lógicas de Reveal e Scroll da Navbar migraram para js/motion-system.js para melhor performance.

document.addEventListener("DOMContentLoaded", () => {
    if (window.AppLog) window.AppLog.info('Initializing main.js');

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

    const sizeTierPanelToContent = (activeContent) => {
        if (!tierPanel || !activeContent) return;

        if (!tierPanel.style.transition) {
            tierPanel.style.transition = 'height 500ms ease';
        }

        const baseHeight = getTierPanelBaseHeight();

        if (baseHeight > 0) {
            tierPanel.style.height = baseHeight + 'px';
            // Force reflow so measurement works even when shrinking
            void tierPanel.offsetHeight;
        } else {
            tierPanel.style.height = '';
        }

        const neededHeight = Math.max(baseHeight, activeContent.scrollHeight);
        tierPanel.style.height = neededHeight + 'px';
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
        let activeContent = null;

        tierContents.forEach(content => {
            if (content.id === targetId) {
                content.classList.remove('opacity-0', 'translate-y-8', 'pointer-events-none');
                content.classList.add('opacity-100', 'translate-y-0');
                content.style.zIndex = '10';
                activeContent = content;
            } else {
                content.classList.remove('opacity-100', 'translate-y-0');
                content.classList.add('opacity-0', 'translate-y-8', 'pointer-events-none');
                content.style.zIndex = '0';
            }
        });

        sizeTierPanelToContent(activeContent);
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

                const targetId = activeBtn && activeBtn.getAttribute('data-target');
                const activeContent = targetId ? document.getElementById(targetId) : null;
                sizeTierPanelToContent(activeContent);
            });
        });

        window.addEventListener('load', () => {
            const activeBtn = getActiveTierBtn();
            window.requestAnimationFrame(() => {
                positionTierIndicator(activeBtn);

                const targetId = activeBtn && activeBtn.getAttribute('data-target');
                const activeContent = targetId ? document.getElementById(targetId) : null;
                sizeTierPanelToContent(activeContent);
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
