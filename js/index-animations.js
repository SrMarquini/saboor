document.addEventListener('DOMContentLoaded', () => {
            if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
                gsap.registerPlugin(ScrollTrigger);
                let mm = gsap.matchMedia();

                /* =========================================================
                   DESKTOP ANIMATION (>= 900px)
                   Horizontal Image Split -> Sequential 180deg Flip
                   ========================================================= */
                mm.add("(min-width: 900px)", () => {
                    const tlDesktop = gsap.timeline({
                        scrollTrigger: {
                            trigger: ".modos-scroll-container",
                            start: "top top",
                            end: "bottom bottom",
                            scrub: 1,
                        }
                    });

                    // 0. Entrada do Título Unificada (y: 0 é o centro exato do Flexbox)
                    tlDesktop.fromTo(".modos-title-area", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1 }, 0);

                    // Esconde os textos das costas para a entrada progressiva (Staggered Reveal)
                    gsap.set(".modo-back .text-content > *", { y: 20, opacity: 0 });

                    // 1. Image separation phase (Usando CSS Variables)
                    tlDesktop.to("#modo1", { "--sx": -60, "--sy": -15, "--srz": -4, "--sry": -10, duration: 2, ease: "power2.inOut" }, 1);
                    tlDesktop.to("#modo3", { "--sx": 60, "--sy": -15, "--srz": 4, "--sry": 10, duration: 2, ease: "power2.inOut" }, 1);

                    // Z-Shadows: Aplicados nas faces para evitar artefatos de clipping em 3D
                    tlDesktop.to([".modo-front", ".modo-back"], { boxShadow: "0px 20px 40px rgba(0,0,0,0.4)", duration: 2 }, 1);
                    tlDesktop.to(".modo-flipper", { boxShadow: "none", duration: 0 }, 1); // Clean up any old flipper shadow

                    // Arredondamento das fatias (Consistente com 24px)
                    tlDesktop.to([".modo-front", ".modo-back"], { borderRadius: "24px", duration: 2 }, 1);

                    // 2. Sequential 3D Flip Phase (starts at 3)
                    tlDesktop.to(".flipper-1", { "--sflip": 180, duration: 1.5, ease: "power2.inOut" }, 3);
                    tlDesktop.to(".flipper-2", { "--sflip": 180, duration: 1.5, ease: "power2.inOut" }, 3.5);
                    tlDesktop.to(".flipper-3", { "--sflip": 180, duration: 1.5, ease: "power2.inOut" }, 4);

                    // 3. Staggered Text Reveal
                    tlDesktop.to("#modo1 .text-content > *", { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: "power2.out" }, 3.7);
                    tlDesktop.to("#modo2 .text-content > *", { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: "power2.out" }, 4.2);
                    tlDesktop.to("#modo3 .text-content > *", { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: "power2.out" }, 4.7);

                    tlDesktop.to({}, { duration: 1.5 }); // padding

                    // Mouse Interaction Listeners (Desktop Only)
                    const cards = [
                        { id: "#modo1", flipper: ".flipper-1", cancelRotZ: 4, cancelRotY: 10 },
                        { id: "#modo2", flipper: ".flipper-2", cancelRotZ: 0, cancelRotY: 0 },
                        { id: "#modo3", flipper: ".flipper-3", cancelRotZ: -4, cancelRotY: -10 }
                    ];

                    cards.forEach(card => {
                        const el = document.querySelector(card.id);
                        const f = document.querySelector(card.flipper);
                        if (!el || !f) return;

                        el.addEventListener("mouseenter", () => {
                            if (tlDesktop.progress() > 0.6) {
                                gsap.to(el, { "--hrz": card.cancelRotZ, "--hry": card.cancelRotY, zIndex: 10, duration: 0.4, ease: "power2.out", overwrite: "auto" });
                                gsap.to(f, { "--hscale": 1.05, duration: 0.4, ease: "power2.out", overwrite: "auto" });
                            }
                        });

                        el.addEventListener("mousemove", (e) => {
                            if (tlDesktop.progress() > 0.6) {
                                const rect = el.getBoundingClientRect();
                                const x = e.clientX - rect.left;
                                const y = e.clientY - rect.top;
                                const percentX = (x - rect.width / 2) / (rect.width / 2);
                                const percentY = (y - rect.height / 2) / (rect.height / 2);
                                gsap.to(el, { "--track-x": -(percentY * 5), "--track-y": (percentX * 5), duration: 0.2, ease: "power1.out", overwrite: "auto" });
                            }
                        });

                        el.addEventListener("mouseleave", () => {
                            gsap.to(el, { "--hrz": 0, "--hry": 0, "--track-x": 0, "--track-y": 0, zIndex: 1, duration: 0.5, ease: "power2.out", overwrite: "auto" });
                            gsap.to(f, { "--hscale": 1, duration: 0.5, ease: "power2.out", overwrite: "auto" });
                        });
                    });

                    // Cleanup se voltar no scroll
                    tlDesktop.eventCallback("onUpdate", () => {
                        if (tlDesktop.progress() <= 0.6) {
                            gsap.to(".modo-slot", { "--hrz": 0, "--hry": 0, zIndex: 1, duration: 0.3, overwrite: "auto" });
                            gsap.to(".modo-flipper", { "--hscale": 1, duration: 0.3, overwrite: "auto" });
                        }
                    });
                });

                /* =========================================================
                   MOBILE ANIMATION (< 900px)
                   Vertical 3D Stacking -> Fan Out & Z-Index Shuffle
                   ========================================================= */
                mm.add("(max-width: 899px)", () => {
                    gsap.set("#modo1", { zIndex: 3 });
                    gsap.set("#modo2", { zIndex: 2 });
                    gsap.set("#modo3", { zIndex: 1 });
                    gsap.set(".modo-flipper", { rotateY: 0, transformOrigin: "center bottom" });

                    const tlMobile = gsap.timeline({
                        scrollTrigger: {
                            trigger: ".modos-scroll-container",
                            start: "top top",
                            end: "bottom bottom",
                            scrub: 1,
                        }
                    });

                    // Entrada do Título (Sincronizada com o Flexbox)
                    tlMobile.fromTo(".modos-title-area", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1 }, 0);

                    // Phase 1: FAN OUT
                    tlMobile.to("#modo1", { yPercent: -4, rotateZ: -2, duration: 1 }, 1)
                        .to("#modo2", { yPercent: 4, rotateZ: 3, duration: 1 }, 1)
                        .to("#modo3", { yPercent: 12, rotateZ: 7, duration: 1 }, 1);

                    // Phase 2: BRING CARD 2 TO FRONT
                    tlMobile.to("#modo1", { yPercent: -30, scale: 0.85, opacity: 0.4, zIndex: 1, duration: 1.5 }, 2)
                        .to("#modo2 .modo-back", { scale: 1.05, rotateZ: 0, zIndex: 3, boxShadow: "0 30px 60px -10px rgba(0,0,0,0.7)", duration: 1.5 }, 2)
                        .to("#modo3", { yPercent: 8, rotateZ: 4, zIndex: 2, duration: 1.5 }, 2);

                    // Phase 3: BRING CARD 3 TO FRONT
                    tlMobile.to("#modo2", { yPercent: -30, scale: 0.85, opacity: 0.4, zIndex: 1, duration: 1.5 }, 3.5)
                        .to("#modo3 .modo-back", { scale: 1.05, rotateZ: 0, zIndex: 3, boxShadow: "0 30px 60px -10px rgba(0,0,0,0.8)", duration: 1.5 }, 3.5)
                        .to("#modo1", { yPercent: -35, scale: 0.75, opacity: 0.1, zIndex: 0, duration: 1.5 }, 3.5);

                    tlMobile.to({}, { duration: 1 });
                });
                const isMobileHeader = window.innerWidth <= 768;

                // Calculate scale precisely so the title fills exactly 90vw on load
                // Standard title font size on load (1 scale): clamp(2.5rem, 8vw, 4.5rem);
                // We'll calculate the base VW and the scale required.
                const titleEl = document.querySelector('.fw-title');
                let startScale = isMobileHeader ? 2.2 : 3.4; // Fallback

                if (titleEl) {
                    // Limpa temporariamente o scale e inline styles de transform (se houver via GSAP)
                    // para capturar a largura real final que o elemento tem quando finaliza a animação
                    const tempTransform = titleEl.style.transform;
                    titleEl.style.transform = 'none';

                    // Pega o width base SEM a escala para basearmos a matemática
                    const rect = titleEl.getBoundingClientRect();
                    const baseWidth = rect.width || window.innerWidth * 0.5;

                    titleEl.style.transform = tempTransform; // Devolve o layout original

                    // Determine scale to reach 90vw 
                    const targetWidth = window.innerWidth * 0.9;

                    startScale = targetWidth / baseWidth;
                    // Cap it to sane boundaries so it doesn't get ridiculously huge
                    startScale = Math.min(Math.max(startScale, 1.5), 15);
                }

                const startY = isMobileHeader ? 80 : 126;
                const startCardsY = isMobileHeader ? 200 : 420;

                gsap.set(".fw-title", {
                    opacity: 0.5,
                    y: startY,
                    scale: startScale,
                    transformOrigin: "center center"
                });

                gsap.set(".fw-subtitle", {
                    opacity: 0,
                    y: 34
                });

                gsap.set(".fw-slideshow-wrap", {
                    opacity: 0,
                    y: startCardsY
                });

                const fwTimeline = gsap.timeline({
                    scrollTrigger: {
                        trigger: "#programadas-header-section",
                        start: "top top",
                        end: "bottom bottom",
                        scrub: 1,
                    }
                });

                fwTimeline
                    .to(".fw-title", {
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        transformOrigin: "center center",
                        duration: 4,
                        ease: "power2.out"
                    }, 0)
                    .to(".fw-subtitle", {
                        opacity: 1,
                        y: 0,
                        duration: 3,
                        ease: "power2.out"
                    }, 1)
                    .to(".fw-slideshow-wrap", {
                        opacity: 1,
                        y: 0,
                        duration: 4,
                        ease: "power2.out"
                    }, 1.5);
            }
        });
