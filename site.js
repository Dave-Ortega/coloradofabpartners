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

    // Hero video with a pause/play control (WCAG 2.2.2 Pause, Stop, Hide).
    // A visitor's pause is remembered for the rest of their visit, and
    // "reduce motion" starts the video paused on the poster frame.
    function initHeroVideo() {
        const video = document.querySelector('.hero-video');
        const toggle = document.querySelector('.hero-video-toggle');

        if (!video) {
            return;
        }

        initHeroVideoFocus(video);

        const storageKey = 'cfp-hero-video-paused';
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let userPaused = reduceMotion.matches;

        try {
            if (window.sessionStorage.getItem(storageKey) === '1') {
                userPaused = true;
            }
        } catch (error) {
            // Storage can be blocked; the control still works for this page.
        }

        function setState(paused) {
            if (!toggle) {
                return;
            }
            toggle.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video');
            toggle.classList.toggle('is-paused', paused);
        }

        function play() {
            const attempt = video.play();
            setState(false);
            if (attempt && typeof attempt.catch === 'function') {
                attempt.catch(() => setState(true));
            }
        }

        function pause() {
            video.pause();
            setState(true);
        }

        function remember(paused) {
            try {
                if (paused) {
                    window.sessionStorage.setItem(storageKey, '1');
                } else {
                    window.sessionStorage.removeItem(storageKey);
                }
            } catch (error) {
                // Ignore blocked storage.
            }
        }

        if (userPaused) {
            video.removeAttribute('autoplay');
            pause();
        }

        if (toggle) {
            toggle.hidden = false;
            toggle.addEventListener('click', () => {
                userPaused = !video.paused;
                remember(userPaused);
                if (userPaused) {
                    pause();
                } else {
                    play();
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

    // Native quote form. Posts to the same Google Form the site used to embed,
    // so responses keep arriving in the same place. Google doesn't allow reading
    // the reply cross-origin, so a completed request is treated as delivered.
    //
    // The Google address is kept out of the page's HTML and pieced together
    // here only when someone submits, so bots that scrape pages for <form
    // action="..."> never find it. This slows down basic spam bots; it does
    // not stop ones that run the page's JavaScript. Without JavaScript the
    // form is hidden and visitors are asked to email instead (see index.html).
    const QUOTE_FORM_ID = ['1FAIpQLSf5I2VfJZzz0mpXrS9y', 'KTdcJhA1Cj4Na9E9h8egwT32q_KoBQ'];

    function quoteFormEndpoint() {
        return ['https://docs.google.com', 'forms', 'd', 'e', QUOTE_FORM_ID.join(''), 'formResponse'].join('/');
    }

    function initQuoteForm() {
        const form = document.getElementById('quote-form');
        const success = document.getElementById('quote-form-success');

        if (!form || !success) {
            return;
        }

        // Very old browsers without fetch: let the form post straight to Google.
        if (typeof window.fetch !== 'function') {
            form.method = 'POST';
            form.action = quoteFormEndpoint();
            return;
        }

        const status = form.querySelector('.form-status');
        const button = form.querySelector('button[type="submit"]');
        const trap = form.querySelector('input[name="website"]');
        const buttonLabel = button ? button.textContent : '';

        form.setAttribute('novalidate', '');

        // Written, per-field error messages (WCAG 3.3.1 / 3.3.3), not color alone.
        const fields = Array.from(form.querySelectorAll('input[required], textarea[required]'));

        function fieldLabel(field) {
            const label = form.querySelector(`label[for="${field.id}"]`);
            return label ? label.childNodes[0].textContent.trim() : 'This field';
        }

        function validateField(field) {
            const error = document.getElementById(field.getAttribute('aria-describedby'));
            let message = '';

            if (field.validity.valueMissing) {
                message = field.tagName === 'TEXTAREA'
                    ? 'Please add a few details about your project.'
                    : `${fieldLabel(field)} is required.`;
            } else if (field.validity.typeMismatch && field.type === 'email') {
                message = 'Enter an email address like name@example.com.';
            }

            field.setAttribute('aria-invalid', message ? 'true' : 'false');
            if (error) {
                error.textContent = message;
                error.hidden = !message;
            }
            return !message;
        }

        fields.forEach((field) => {
            field.addEventListener('blur', () => {
                if (form.classList.contains('was-validated')) {
                    validateField(field);
                }
            });
            field.addEventListener('input', () => {
                if (field.getAttribute('aria-invalid') === 'true') {
                    validateField(field);
                }
            });
        });

        // Let the project box grow with its text so it never scrolls inside
        // itself. Modern Chrome does this in CSS (field-sizing); others need help.
        const textarea = form.querySelector('textarea');
        const cssGrows = window.CSS && CSS.supports && CSS.supports('field-sizing', 'content');
        if (textarea && !cssGrows) {
            const grow = () => {
                textarea.style.height = 'auto';
                textarea.style.height = `${textarea.scrollHeight + 2}px`;
            };
            textarea.style.overflowY = 'hidden';
            textarea.addEventListener('input', grow);
            grow();
        }

        function showSendError() {
            status.innerHTML = 'Something went wrong sending your request. Please try again, or email us at <a href="mailto:sales@coloradofabpartners.com">sales@coloradofabpartners.com</a>.';
            status.classList.add('is-error');
        }

        // Cloudflare Turnstile. Usually passes unseen; shows a checkbox only to
        // visitors it isn't sure about. The Worker at data-endpoint verifies the
        // token. Until both data values are set in index.html, the form posts
        // straight to Google as before.
        const endpoint = form.dataset.endpoint;
        const sitekey = form.dataset.sitekey;
        const useCaptcha = Boolean(endpoint && sitekey);
        let captchaId = null;
        let captchaToken = '';
        let captchaFailed = false;
        let sendWhenReady = false;

        function captchaError() {
            captchaToken = '';
            captchaFailed = true;
            if (sendWhenReady) {
                sendWhenReady = false;
                showSendError();
            }
            return true;
        }

        function resetCaptcha() {
            captchaToken = '';
            captchaFailed = false;
            if (captchaId !== null) {
                window.turnstile.reset(captchaId);
            }
        }

        function loadCaptcha() {
            captchaFailed = false;
            const script = document.createElement('script');
            script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
            script.async = true;
            script.onerror = captchaError;
            script.onload = () => {
                const box = document.createElement('div');
                form.insertBefore(box, form.querySelector('.form-actions'));
                captchaId = window.turnstile.render(box, {
                    sitekey,
                    theme: 'light',
                    size: 'flexible',
                    appearance: 'interaction-only',
                    'response-field': false,
                    callback: (token) => {
                        captchaToken = token;
                        captchaFailed = false;
                        if (sendWhenReady) {
                            sendWhenReady = false;
                            form.requestSubmit();
                        }
                    },
                    'expired-callback': () => { captchaToken = ''; },
                    'error-callback': captchaError
                });
            };
            document.head.appendChild(script);
        }

        if (useCaptcha) {
            loadCaptcha();
        }

        form.addEventListener('submit', (event) => {
            event.preventDefault();
            form.classList.add('was-validated');

            const invalid = fields.filter((field) => !validateField(field));
            if (invalid.length) {
                status.textContent = invalid.length === 1
                    ? 'Please fix 1 field before sending.'
                    : `Please fix ${invalid.length} fields before sending.`;
                status.classList.add('is-error');
                invalid[0].focus();
                return;
            }

            // Bots tend to fill every field; people never see this one.
            if (trap && trap.value) {
                return;
            }

            // No captcha result yet: send automatically as soon as there is one.
            if (useCaptcha && !captchaToken) {
                if (captchaFailed) {
                    if (captchaId === null) {
                        loadCaptcha();
                    } else {
                        resetCaptcha();
                    }
                }
                sendWhenReady = true;
                status.classList.remove('is-error');
                status.textContent = 'Running a quick security check. If a checkbox appears, please tick it and your request will send.';
                return;
            }

            const data = new URLSearchParams();
            new FormData(form).forEach((value, key) => {
                if (key !== 'website') {
                    data.append(key, value);
                }
            });

            if (useCaptcha) {
                data.append('cf-turnstile-response', captchaToken);
            }

            status.textContent = '';
            status.classList.remove('is-error');
            if (button) {
                button.disabled = true;
                button.textContent = 'Sending…';
            }

            const request = useCaptcha
                ? fetch(endpoint, { method: 'POST', body: data }).then((response) => {
                    if (!response.ok) {
                        throw new Error(`Quote form: ${response.status}`);
                    }
                })
                : fetch(quoteFormEndpoint(), { method: 'POST', mode: 'no-cors', body: data });

            request
                .then(() => {
                    form.hidden = true;
                    success.hidden = false;
                    success.focus();
                })
                .catch(() => {
                    showSendError();
                    // Each captcha result works only once.
                    if (useCaptcha) {
                        resetCaptcha();
                    }
                })
                .finally(() => {
                    if (button) {
                        button.disabled = false;
                        button.textContent = buttonLabel;
                    }
                });
        });

        form.addEventListener('input', () => {
            if (status.classList.contains('is-error') && form.checkValidity()) {
                status.textContent = '';
                status.classList.remove('is-error');
            }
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
        initQuoteForm();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeSite);
    } else {
        initializeSite();
    }
})();
