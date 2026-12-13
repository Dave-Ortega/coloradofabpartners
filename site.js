(function () {
    function initSkipLinks() {
        const skipLinks = document.querySelectorAll('.skip-link[href^="#"]');

        skipLinks.forEach((link) => {
            link.addEventListener('click', () => {
                const targetSelector = link.getAttribute('href');
                const target = targetSelector ? document.querySelector(targetSelector) : null;

                if (!target) {
                    return;
                }

                requestAnimationFrame(() => {
                    if (!target.hasAttribute('tabindex')) {
                        target.setAttribute('tabindex', '-1');
                    }

                    target.focus();
                });
            });
        });
    }

    function initSmoothScrolling() {
        const pageAnchors = document.querySelectorAll('a[href^="#"]:not(.skip-link)');
        const navBar = document.querySelector('.navbar');

        function getAnchorOffset() {
            if (!navBar) {
                return 8;
            }

            return Math.ceil(navBar.getBoundingClientRect().height + 32);
        }

        function getScrollTarget(target) {
            const heading = target.querySelector('.eyebrow') || target.querySelector('.section-title');

            return heading || target;
        }

        function updateAnchorOffset() {
            document.documentElement.style.setProperty('--nav-scroll-offset', `${getAnchorOffset()}px`);
        }

        updateAnchorOffset();

        if (typeof ResizeObserver === 'function' && navBar) {
            const navResizeObserver = new ResizeObserver(updateAnchorOffset);
            navResizeObserver.observe(navBar);
        } else {
            window.addEventListener('resize', updateAnchorOffset);
        }

        pageAnchors.forEach((link) => {
            link.addEventListener('click', (event) => {
                const targetSelector = link.getAttribute('href');

                if (!targetSelector || targetSelector === '#') {
                    return;
                }

                const target = document.querySelector(targetSelector);

                if (!target) {
                    return;
                }

                event.preventDefault();

                const scrollTarget = getScrollTarget(target);

                const targetTop = Math.max(
                    scrollTarget.getBoundingClientRect().top + window.scrollY - getAnchorOffset(),
                    0
                );

                window.scrollTo({
                    top: targetTop,
                    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
                });

                if (window.location.hash !== targetSelector) {
                    window.history.pushState(null, '', targetSelector);
                }
            });
        });
    }

    function initMobileNavigation() {
        const mobileMenuButton = document.querySelector('.mobile-menu-button');
        const navLinks = document.querySelector('.nav-links');

        if (!mobileMenuButton || !navLinks) {
            return;
        }

        const mobileMediaQuery = window.matchMedia('(max-width: 1100px)');

        function isMobileViewport() {
            return mobileMediaQuery.matches;
        }

        function setMenuState(isOpen) {
            if (!isMobileViewport()) {
                navLinks.classList.remove('active');
                mobileMenuButton.setAttribute('aria-expanded', 'false');
                navLinks.removeAttribute('aria-hidden');
                return;
            }

            navLinks.classList.toggle('active', isOpen);
            mobileMenuButton.setAttribute('aria-expanded', String(isOpen));
            navLinks.setAttribute('aria-hidden', String(!isOpen));
        }

        function closeMenu(options) {
            const shouldRestoreFocus = options && options.restoreFocus;
            setMenuState(false);

            if (shouldRestoreFocus) {
                mobileMenuButton.focus();
            }
        }

        mobileMenuButton.addEventListener('click', () => {
            if (!isMobileViewport()) {
                return;
            }

            const isOpen = navLinks.classList.contains('active');
            setMenuState(!isOpen);
        });

        document.addEventListener('click', (event) => {
            if (!isMobileViewport()) {
                return;
            }

            const clickedInsideMenu = navLinks.contains(event.target);
            const clickedMenuButton = mobileMenuButton.contains(event.target);

            if (!clickedInsideMenu && !clickedMenuButton && navLinks.classList.contains('active')) {
                closeMenu();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && navLinks.classList.contains('active')) {
                closeMenu({ restoreFocus: true });
            }
        });

        navLinks.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => {
                if (isMobileViewport()) {
                    closeMenu();
                }
            });
        });

        if (typeof mobileMediaQuery.addEventListener === 'function') {
            mobileMediaQuery.addEventListener('change', () => setMenuState(false));
        } else {
            window.addEventListener('resize', () => setMenuState(false));
        }

        setMenuState(false);
    }

    function initProjectModal() {
        const modal = document.getElementById('project-modal');

        if (!modal) {
            return;
        }

        const modalImage = document.getElementById('project-modal-image');
        const modalTitle = document.getElementById('project-modal-title');
        const modalCounter = document.getElementById('project-modal-counter');
        const modalThumbnails = document.getElementById('project-modal-thumbnails');
        const openButtons = document.querySelectorAll('.project-photo-item');
        const closeButton = document.querySelector('.project-modal-close');
        const prevButton = document.querySelector('.project-modal-nav.prev');
        const nextButton = document.querySelector('.project-modal-nav.next');

        if (!modalImage || !modalTitle || !modalCounter || !modalThumbnails || !closeButton || !prevButton || !nextButton) {
            return;
        }

        let activeProjectLabel = '';
        let activeImages = [];
        let activeIndex = 0;
        let lastFocusedElement = null;

        function getFocusableElements() {
            return Array.from(
                modal.querySelectorAll(
                    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                )
            );
        }

        function renderModalImage() {
            const imagePath = activeImages[activeIndex];
            const imagePosition = activeIndex + 1;
            const imageCount = activeImages.length;

            modalImage.src = imagePath;
            modalImage.alt = activeProjectLabel + ', gallery image ' + imagePosition + ' of ' + imageCount;
            modalTitle.textContent = activeProjectLabel + ' gallery';
            modalCounter.textContent = 'Photo ' + imagePosition + ' of ' + imageCount;

            prevButton.disabled = imageCount < 2;
            nextButton.disabled = imageCount < 2;

            Array.from(modalThumbnails.querySelectorAll('.project-modal-thumbnail')).forEach((thumbnailButton, index) => {
                const isActive = index === activeIndex;
                thumbnailButton.classList.toggle('is-active', isActive);
                thumbnailButton.setAttribute('aria-current', isActive ? 'true' : 'false');
            });
        }

        function buildThumbnails() {
            modalThumbnails.innerHTML = '';

            activeImages.forEach((imagePath, index) => {
                const thumbnailButton = document.createElement('button');
                const thumbnailImage = document.createElement('img');
                const imageNumber = index + 1;

                thumbnailButton.type = 'button';
                thumbnailButton.className = 'project-modal-thumbnail';
                thumbnailButton.setAttribute('aria-label', 'Show photo ' + imageNumber + ' for ' + activeProjectLabel);
                thumbnailButton.addEventListener('click', () => {
                    activeIndex = index;
                    renderModalImage();
                });

                thumbnailImage.src = imagePath;
                thumbnailImage.alt = '';
                thumbnailImage.loading = 'lazy';
                thumbnailImage.decoding = 'async';

                thumbnailButton.appendChild(thumbnailImage);
                modalThumbnails.appendChild(thumbnailButton);
            });
        }

        function openProject(projectLabel, images, triggerButton) {
            if (!images.length) {
                return;
            }

            lastFocusedElement = triggerButton || document.activeElement;
            activeProjectLabel = projectLabel;
            activeImages = Array.from(new Set(images));
            activeIndex = 0;

            buildThumbnails();
            renderModalImage();
            modal.classList.add('open');
            modal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            closeButton.focus();
        }

        function closeProject() {
            modal.classList.remove('open');
            modal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            modalImage.src = '';
            modalImage.alt = '';
            modalCounter.textContent = '';
            modalTitle.textContent = 'Project gallery';
            modalThumbnails.innerHTML = '';

            if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
                lastFocusedElement.focus();
            }
        }

        function showPrevious() {
            activeIndex = (activeIndex - 1 + activeImages.length) % activeImages.length;
            renderModalImage();
        }

        function showNext() {
            activeIndex = (activeIndex + 1) % activeImages.length;
            renderModalImage();
        }

        openButtons.forEach((button) => {
            button.addEventListener('click', () => {
                const projectLabel = button.getAttribute('data-project') || 'Project';
                const images = (button.getAttribute('data-images') || '').split('|').filter(Boolean);

                openProject(projectLabel, images, button);
            });
        });

        closeButton.addEventListener('click', closeProject);
        prevButton.addEventListener('click', showPrevious);
        nextButton.addEventListener('click', showNext);

        modal.addEventListener('click', (event) => {
            if (event.target === modal) {
                closeProject();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (!modal.classList.contains('open')) {
                return;
            }

            if (event.key === 'Escape') {
                event.preventDefault();
                closeProject();
                return;
            }

            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                showPrevious();
                return;
            }

            if (event.key === 'ArrowRight') {
                event.preventDefault();
                showNext();
                return;
            }

            if (event.key === 'Tab') {
                const focusableElements = getFocusableElements();

                if (!focusableElements.length) {
                    event.preventDefault();
                    return;
                }

                const firstElement = focusableElements[0];
                const lastElement = focusableElements[focusableElements.length - 1];

                if (event.shiftKey && document.activeElement === firstElement) {
                    event.preventDefault();
                    lastElement.focus();
                } else if (!event.shiftKey && document.activeElement === lastElement) {
                    event.preventDefault();
                    firstElement.focus();
                }
            }
        });
    }

    // On narrow portrait screens only the middle of the wide video is visible.
    // data-mobile-focus lists time ranges (seconds) where the crop should
    // shift sideways instead, e.g. to keep the stone in frame rather than
    // a cabinet. Switches on the exact frame using requestVideoFrameCallback.
    function initHeroVideoFocus(video) {
        let scenes;

        try {
            scenes = JSON.parse(video.getAttribute('data-mobile-focus') || '[]');
        } catch (error) {
            return;
        }

        if (!scenes.length) {
            return;
        }

        const portrait = window.matchMedia('(max-aspect-ratio: 1/1)');
        let current = '';

        function apply(time) {
            let position = '';

            if (portrait.matches) {
                const scene = scenes.find((item) => time >= item.from && time < item.to);
                position = scene ? `${scene.x} 50%` : '';
            }

            if (position !== current) {
                current = position;
                video.style.objectPosition = position;
            }
        }

        if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) {
            const onFrame = (now, metadata) => {
                apply(metadata.mediaTime);
                video.requestVideoFrameCallback(onFrame);
            };
            video.requestVideoFrameCallback(onFrame);
        } else {
            video.addEventListener('timeupdate', () => apply(video.currentTime));
        }

        const onChange = () => apply(video.currentTime);
        if (typeof portrait.addEventListener === 'function') {
            portrait.addEventListener('change', onChange);
        }
    }

    function initHeroVideo() {
        const video = document.querySelector('.hero-video');
        const toggle = document.querySelector('.hero-video-toggle');

        if (!video) {
            return;
        }

        initHeroVideoFocus(video);

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let userPaused = false;

        function setState(paused) {
            if (!toggle) {
                return;
            }
            toggle.setAttribute('aria-pressed', String(paused));
            toggle.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video');
            toggle.classList.toggle('is-paused', paused);
        }

        function play() {
            const attempt = video.play();
            if (attempt && typeof attempt.catch === 'function') {
                attempt.catch(() => setState(true));
            }
            setState(false);
        }

        function pause() {
            video.pause();
            setState(true);
        }

        if (reduceMotion.matches) {
            userPaused = true;
            pause();
        }

        if (toggle) {
            toggle.addEventListener('click', () => {
                userPaused = !video.paused;
                if (video.paused) {
                    play();
                } else {
                    pause();
                }
            });
        }

        // Save battery/CPU when the hero is scrolled out of view.
        if ('IntersectionObserver' in window) {
            new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (userPaused) {
                        return;
                    }
                    if (entry.isIntersecting) {
                        play();
                    } else {
                        video.pause();
                    }
                });
            }, { threshold: 0.1 }).observe(video);
        }
    }

    function initNavbarScroll() {
        const navBar = document.querySelector('.navbar');

        if (!navBar) {
            return;
        }

        function update() {
            navBar.classList.toggle('is-scrolled', window.scrollY > 24);
        }

        update();
        window.addEventListener('scroll', update, { passive: true });
    }

    function initScrollReveal() {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
            return;
        }

        const groups = [
            '.section-header',
            '.step-card',
            '.about-content',
            '.about-image',
            '.service-card',
            '.expertise-block',
            '.cta-section .container',
            '.contact-intro',
            '.contact-form-shell',
            '.location-grid',
            '.project-photo-item',
            '.accessibility-content'
        ];
        const items = document.querySelectorAll(groups.join(','));

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

        items.forEach((item) => {
            // Stagger siblings of the same kind (cards in a row, gallery tiles).
            const kind = item.classList[0];
            const siblings = Array.from(item.parentElement ? item.parentElement.children : []);
            const index = siblings.filter((el) => el.classList.contains(kind)).indexOf(item);
            item.style.transitionDelay = `${(Math.max(index, 0) % 3) * 90}ms`;
            item.classList.add('reveal');
            observer.observe(item);
        });
    }

    function initializeSite() {
        initSkipLinks();
        initSmoothScrolling();
        initMobileNavigation();
        initProjectModal();
        initHeroVideo();
        initNavbarScroll();
        initScrollReveal();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeSite);
    } else {
        initializeSite();
    }
})();
