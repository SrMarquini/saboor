/**
 * js/motion-system.js
 * ===========================
 * SABÔOR Design System — Motion Engine
 * Gerencia Reveals, Navbar Scroll, Page Transitions e Parallax
 * utilizando IntersectionObserver e requestAnimationFrame de alta performance.
 */

const MotionEngine = (() => {
    let _reducedMotion = false;
    let _rafId = null;
    let _lastScrollY = window.scrollY;
    let _ticking = false;

    // Elementos da Navbar cacheados
    const _navbar = document.getElementById('navbar');
    const _navBg = document.getElementById('nav-bg');
    let _isNavScrolled = false; // Estado atual para evitar thrashing

    /**
     * INIT PREFERS REDUCED MOTION
     */
    const initReducedMotion = () => {
        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        _reducedMotion = mediaQuery.matches;

        // Listener dinâmico caso o usuário mude nas confs do SO enquanto usa
        mediaQuery.addEventListener('change', e => {
            _reducedMotion = e.matches;
            if (_reducedMotion) {
                document.body.classList.add('reduced-motion-active');
                forceRevealAll();
            } else {
                document.body.classList.remove('reduced-motion-active');
            }
        });

        if (_reducedMotion) {
            document.body.classList.add('reduced-motion-active');
        }
    };

    /**
     * REVEAL ANIMATIONS (Intersection Observer)
     */
    const initReveals = () => {
        if (_reducedMotion) {
            forceRevealAll();
            return;
        }

        const observerOptions = {
            root: null,
            rootMargin: '0px',
            threshold: 0.15
        };

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const el = entry.target;

                    // Adiciona as classes de gatilho
                    el.classList.add('visible', 'active');

                    // Lógica portabilizada do main.js: Contadores
                    const counters = el.querySelectorAll('.counter');
                    if (counters.length > 0) {
                        counters.forEach(counter => {
                            const target = +counter.getAttribute('data-target');
                            _animateValue(counter, 0, target, 1500);
                            counter.classList.remove('counter'); // Evita retrigger acidental
                        });
                    }

                    // Lógica portabilizada: Stamp do Clube
                    if (el.id === 'clube') {
                        setTimeout(() => {
                            const stamp = document.getElementById('club-stamp');
                            if (stamp) {
                                stamp.classList.remove('scale-150', 'opacity-0');
                                stamp.classList.add('scale-100', 'opacity-100');
                            }
                        }, 500);
                    }

                    // Desobliga o Observer de assistir esse elemento (Perf Boost)
                    obs.unobserve(el);
                }
            });
        }, observerOptions);

        const targets = document.querySelectorAll(
            '.reveal, .reveal-up, .reveal-scale, .reveal-left, .reveal-right, .path-draw, #clube'
        );
        targets.forEach(el => observer.observe(el));
    };

    /**
     * FORÇA EXIBIÇÃO EM reduced-motion OU FALLBACK
     */
    const forceRevealAll = () => {
        const targets = document.querySelectorAll('.reveal, .reveal-up, .reveal-scale, .reveal-left, .reveal-right');
        targets.forEach(el => {
            el.classList.add('visible', 'active');
        });
    };

    /**
     * SCROLL LOOP (requestAnimationFrame based)
     * Resolve layout thrashing substituindo window.addEventListener('scroll') ingênuo.
     */
    const initScrollRAF = () => {
        if (!_navbar || !_navBg) return;

        // Ouve passivamente, não executa o Paint diretamente
        window.addEventListener('scroll', () => {
            _lastScrollY = window.scrollY;
            if (!_ticking) {
                _rafId = window.requestAnimationFrame(updateScroll);
                _ticking = true;
            }
        }, { passive: true });

        // Ativação inicial
        updateScroll();
    };

    const updateScroll = () => {
        const threshold = 50; // pixels antes do navbar reduzir
        const shouldBeScrolled = _lastScrollY > threshold;

        // Verifica estado para não tocar no DOM desnecessariamente (Performance)
        if (shouldBeScrolled && !_isNavScrolled) {
            _navbar.classList.add('py-2', 'z-[100]');
            _navbar.classList.remove('py-4');
            _navBg.classList.add('bg-[#0d0d0f]/85', 'backdrop-blur-md', 'border-[rgba(240,235,229,0.06)]', 'shadow-nav');
            _navBg.classList.remove('border-transparent');
            _isNavScrolled = true;
        } else if (!shouldBeScrolled && _isNavScrolled) {
            _navbar.classList.add('py-4');
            _navbar.classList.remove('py-2', 'z-[100]');
            _navBg.classList.remove('bg-[#0d0d0f]/85', 'backdrop-blur-md', 'border-[rgba(240,235,229,0.06)]', 'shadow-nav');
            _navBg.classList.add('border-transparent');
            _isNavScrolled = false;
        }

        // Sync --navbar-h CSS custom property with actual navbar height
        const navH = _navbar.getBoundingClientRect().height;
        document.documentElement.style.setProperty('--navbar-h', navH + 'px');

        // Feature: Parallax simples via Transform
        const parallaxEls = document.querySelectorAll('[data-parallax]');
        if (parallaxEls.length > 0 && !_reducedMotion) {
            parallaxEls.forEach(el => {
                const speed = el.getAttribute('data-parallax') || 0.2;
                const topLimit = el.parentElement ? el.parentElement.offsetTop : 0;
                // Move element down at a fraction of the scroll distance roughly relative to its container
                const dist = (_lastScrollY - topLimit) * speed;
                el.style.transform = `translate3d(0, ${dist}px, 0)`;
            });
        }

        _ticking = false;
    };

    /**
     * PAGE TRANSITIONS (SPA-Like feel sem SPA real)
     */
    const initPageTransitions = () => {
        // Inicializa opacidade no loading
        document.body.classList.remove('is-transitioning');

        // Monitorar links no body que levam ao mesmo origin, ignorando # e target blank
        document.body.addEventListener('click', (e) => {
            const anchor = e.target.closest('a');
            if (!anchor) return;
            if (anchor.target === '_blank' || anchor.getAttribute('target') === '_blank') return;
            if (anchor.href && anchor.hostname === window.location.hostname) {
                // If it's a hash link on the CURRENT page, let browser handle (we will add smooth-scroll via css)
                if (anchor.pathname === window.location.pathname && anchor.hash) {
                    return;
                }

                // Efeito Transition
                e.preventDefault();
                const destination = anchor.href;
                document.body.classList.add('is-transitioning');
                // Aguarda 250ms (tempo sincronizado com global.css transition time)
                setTimeout(() => {
                    window.location.href = destination;
                }, 250);
            }
        });

        // Garante que a transição volte se houver uso do "Voltar" (BFCache)
        window.addEventListener('pageshow', (e) => {
            if (e.persisted) {
                document.body.classList.remove('is-transitioning');
            }
        });
    };

    /**
     * SMOOTH COUNTER UTILITY (Ported from main.js)
     */
    const _animateValue = (obj, start, end, duration) => {
        if (_reducedMotion) {
            obj.innerHTML = end;
            return;
        }
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            obj.innerHTML = Math.floor(progress * (end - start) + start);
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    };

    /**
     * PUBLIC INIT
     */
    return {
        init: () => {
            // Apply HTML base smooth scroll programmatically (better compatibility handling)
            document.documentElement.style.scrollBehavior = 'smooth';

            initReducedMotion();
            initReveals();
            initScrollRAF();
            initPageTransitions();
        }
    };
})();

document.addEventListener('DOMContentLoaded', MotionEngine.init);
