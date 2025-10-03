// Apple-like Cursor Effects
class CursorEffects {
    constructor() {
        this.init();
    }

    init() {
        this.createCursorElements();
        this.bindEvents();
        this.initScrollAnimations();
    }

    createCursorElements() {
        // Create cursor trail
        this.cursorTrail = document.createElement('div');
        this.cursorTrail.className = 'cursor-trail';
        document.body.appendChild(this.cursorTrail);

        // Create cursor dot
        this.cursorDot = document.createElement('div');
        this.cursorDot.className = 'cursor-dot';
        document.body.appendChild(this.cursorDot);
    }

    bindEvents() {
        let mouseX = 0, mouseY = 0;
        let trailX = 0, trailY = 0;

        document.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;

            // Update cursor dot immediately
            this.cursorDot.style.left = mouseX + 'px';
            this.cursorDot.style.top = mouseY + 'px';
        });

        // Smooth trail animation
        const animateTrail = () => {
            trailX += (mouseX - trailX) * 0.1;
            trailY += (mouseY - trailY) * 0.1;

            this.cursorTrail.style.left = trailX + 'px';
            this.cursorTrail.style.top = trailY + 'px';

            requestAnimationFrame(animateTrail);
        };
        animateTrail();

        // Add hover effects to buttons
        document.querySelectorAll('button, .btn-hover').forEach(btn => {
            btn.addEventListener('mouseenter', () => {
                this.cursorTrail.style.transform = 'scale(1.5)';
                this.cursorTrail.style.background = 'radial-gradient(circle, rgba(0,122,255,0.8) 0%, rgba(0,122,255,0) 70%)';
            });

            btn.addEventListener('mouseleave', () => {
                this.cursorTrail.style.transform = 'scale(1)';
                this.cursorTrail.style.background = 'radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 70%)';
            });
        });
    }

    initScrollAnimations() {
        // Scroll reveal animation
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                }
            });
        }, observerOptions);

        // Observe elements for scroll reveal
        document.querySelectorAll('.reveal').forEach(el => {
            observer.observe(el);
        });

        // Parallax effect
        window.addEventListener('scroll', () => {
            const scrolled = window.pageYOffset;
            const parallax = document.querySelector('.parallax-bg');
            if (parallax) {
                parallax.style.transform = `translateY(${scrolled * 0.5}px)`;
            }
        });
    }
}

// Initialize cursor effects
document.addEventListener('DOMContentLoaded', () => {
    new CursorEffects();
});

// Smooth scroll to sections
function smoothScrollTo(target) {
    document.querySelector(target).scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}

// Add loading animation
function showLoadingAnimation() {
    const loadingDiv = document.createElement('div');
    loadingDiv.innerHTML = `
        <div class="loading-overlay">
            <div class="loading-spinner"></div>
            <p>Analyzing your resume...</p>
        </div>
    `;
    document.body.appendChild(loadingDiv);
    
    setTimeout(() => {
        loadingDiv.remove();
    }, 2000);
}

// Add hover effects to cards
function addCardHoverEffects() {
    document.querySelectorAll('.glass-card, .card-hover').forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-8px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0) scale(1)';
        });
    });
}

// Initialize all animations
document.addEventListener('DOMContentLoaded', () => {
    addCardHoverEffects();
});
