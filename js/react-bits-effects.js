/**
 * React Bits Inspired Effects (HTML + Tailwind + Vanilla JS)
 * - Spotlight Cards
 * - Magnetic Buttons
 */

document.addEventListener("DOMContentLoaded", () => {
    initSpotlightCards();
    initMagneticButtons();
    initCountUp();
    initTiltedCards();
    initBlurText();
    initTrueFocus();
    initScrambleText();
    initHoverGridBackground();
});

// Expose for re-init after dynamic DOM changes (catalog, featured products)
window.RBEffects = { initSpotlightCards, initMagneticButtons, initCountUp, initTiltedCards, initBlurText, initTrueFocus, initScrambleText, initHoverGridBackground };

function initCountUp() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    const counters = document.querySelectorAll('.count-up');

    counters.forEach(counter => {
        const target = parseFloat(counter.getAttribute('data-target') || counter.innerText);
        counter.innerText = "0";

        gsap.to(counter, {
            scrollTrigger: {
                trigger: counter,
                start: "top 90%",
                once: true
            },
            innerHTML: target,
            duration: 2.5,
            ease: "power2.out",
            snap: { innerHTML: 1 },
            onUpdate: function() {
                counter.innerHTML = Math.round(this.targets()[0].innerHTML);
            }
        });
    });
}

function initTiltedCards() {
    const tiltedCards = document.querySelectorAll('.tilted-card');
    
    tiltedCards.forEach(card => {
        // Ensure smooth transition for mouseleave reset
        card.style.transition = 'transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)';

        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const rotateX = ((y - centerY) / centerY) * -15;
            const rotateY = ((x - centerX) / centerX) * 15;
            
            // Remove transition during active mouse tracking for instant response
            card.style.transition = 'none';
            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
        });
        
        card.addEventListener('mouseleave', () => {
            // Re-enable transition for smooth bounce-back
            card.style.transition = 'transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)';
            card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
        });
    });
}

function initSpotlightCards() {
    // Select elements that should have the spotlight effect
    const cards = document.querySelectorAll('.spotlight-card');

    cards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            card.style.setProperty('--spotlight-x', `${x}px`);
            card.style.setProperty('--spotlight-y', `${y}px`);
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.setProperty('--spotlight-x', `-1000px`);
            card.style.setProperty('--spotlight-y', `-1000px`);
        });
    });
}

function initMagneticButtons() {
    // Requires GSAP for the smooth effect, which is already loaded in the project
    if (typeof gsap === 'undefined') return;

    const magneticElements = document.querySelectorAll('.magnetic-btn');

    magneticElements.forEach(elem => {
        // Create a wrapper text/content element if not already wrapped, or just move the whole button
        // React Bits magnetic effect usually moves the container slightly towards the cursor
        const xTo = gsap.quickTo(elem, "x", {duration: 0.4, ease: "power3"}, "px");
        const yTo = gsap.quickTo(elem, "y", {duration: 0.4, ease: "power3"}, "px");

        elem.addEventListener("mousemove", (e) => {
            const rect = elem.getBoundingClientRect();
            const relX = e.clientX - (rect.left + rect.width / 2);
            const relY = e.clientY - (rect.top + rect.height / 2);
            
            // Magnetic pull strength (how far it follows the cursor)
            const strength = 0.3; 
            xTo(relX * strength);
            yTo(relY * strength);
        });

        elem.addEventListener("mouseleave", () => {
             // Bounce back
             xTo(0);
             yTo(0);
        });
    });
}

function initBlurText() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    const blurTexts = document.querySelectorAll('.rb-blur-text');
    blurTexts.forEach(el => {
        // Skip if already initialized
        if (el.dataset.initialized) return;
        el.dataset.initialized = 'true';

        const text = el.innerText;
        el.innerHTML = '';
        const words = text.split(' ');
        
        words.forEach((word, wordIndex) => {
            const wordSpan = document.createElement('span');
            wordSpan.style.display = 'inline-block';
            wordSpan.style.whiteSpace = 'nowrap';
            
            const chars = word.split('');
            chars.forEach((char) => {
                const charSpan = document.createElement('span');
                charSpan.innerText = char;
                charSpan.style.display = 'inline-block';
                charSpan.style.opacity = '0';
                charSpan.style.filter = 'blur(10px)';
                charSpan.classList.add('blur-char');
                wordSpan.appendChild(charSpan);
            });
            
            el.appendChild(wordSpan);
            if (wordIndex < words.length - 1) {
                const space = document.createElement('span');
                space.innerHTML = '&nbsp;';
                el.appendChild(space);
            }
        });

        gsap.to(el.querySelectorAll('.blur-char'), {
            scrollTrigger: {
                trigger: el,
                start: "top 85%",
            },
            opacity: 1,
            filter: 'blur(0px)',
            duration: 0.8,
            stagger: 0.03,
            ease: "power2.out"
        });
    });
}

function initTrueFocus() {
    const containers = document.querySelectorAll('.rb-true-focus-container');
    containers.forEach(container => {
        const items = container.querySelectorAll('.rb-true-focus-item');
        
        items.forEach(item => {
            // Add transitions natively to ensure smooth effect
            item.style.transition = 'filter 0.4s ease, opacity 0.4s ease, transform 0.4s ease';

            item.addEventListener('mouseenter', () => {
                items.forEach(sibling => {
                    if (sibling !== item) {
                        sibling.style.filter = 'blur(6px)';
                        sibling.style.opacity = '0.4';
                    }
                });
            });
            item.addEventListener('mouseleave', () => {
                items.forEach(sibling => {
                    sibling.style.filter = 'blur(0px)';
                    sibling.style.opacity = '1';
                });
            });
        });
    });
}

function initScrambleText() {
    const scrambleElements = document.querySelectorAll('.rb-scramble-text');
    const chars = '!<>-_\\\\/[]{}—=+*^?#________';
    
    scrambleElements.forEach(el => {
        const originalText = el.getAttribute('data-scramble-text') || el.innerText;
        el.setAttribute('data-scramble-text', originalText);
        const hoverTrigger = el.classList.contains('scramble-on-hover');

        const scramble = () => {
            let iteration = 0;
            clearInterval(el.scrambleInterval);
            
            el.scrambleInterval = setInterval(() => {
                el.innerText = originalText
                    .split('')
                    .map((letter, index) => {
                        if (index < iteration) return originalText[index];
                        return chars[Math.floor(Math.random() * chars.length)];
                    })
                    .join('');

                if (iteration >= originalText.length) {
                    clearInterval(el.scrambleInterval);
                    el.innerText = originalText;
                }
                iteration += 1 / 3;
            }, 30);
        };

        if (hoverTrigger) {
            el.addEventListener('mouseenter', scramble);
        } else {
            if (typeof ScrollTrigger !== 'undefined') {
                ScrollTrigger.create({
                    trigger: el,
                    start: "top 90%",
                    onEnter: scramble
                });
            } else {
                setTimeout(scramble, 1000);
            }
        }
    });
}

function initHoverGridBackground() {
    const bgContainers = document.querySelectorAll('.rb-squares-bg-container');
    bgContainers.forEach(container => {
        const squareSize = 60;
        
        const drawGrid = () => {
            container.innerHTML = '';
            // Make container an absolute grid wrapper
            container.style.display = 'flex';
            container.style.flexWrap = 'wrap';
            container.style.overflow = 'hidden';

            const cols = Math.ceil(container.clientWidth / squareSize);
            const rows = Math.ceil(container.clientHeight / squareSize);
            const totalSquares = cols * rows;
            
            for (let i = 0; i < totalSquares; i++) {
                const square = document.createElement('div');
                square.style.width = `${100 / cols}%`;
                square.style.height = `${squareSize}px`;
                square.style.borderRight = '1px solid rgba(240, 235, 229, 0.04)';
                square.style.borderBottom = '1px solid rgba(240, 235, 229, 0.04)';
                // Initial fade transition
                square.style.transition = 'background-color 1.5s ease-out';
                
                square.addEventListener('mouseenter', () => {
                    square.style.transition = 'background-color 0s';
                    square.style.backgroundColor = 'rgba(192, 123, 58, 0.25)'; // Accent primary
                    // Start fade out after a slight delay
                    setTimeout(() => {
                        square.style.transition = 'background-color 2s ease-out';
                        square.style.backgroundColor = 'transparent';
                    }, 50);
                });
                container.appendChild(square);
            }
        };

        drawGrid();

        // Optional: Redraw on resize
        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(drawGrid, 200);
        });
    });
}
