document.addEventListener('DOMContentLoaded', () => {
    // -----------------------------------------------------------------------
    // 1. Smooth scroll links & Copy email button
    // -----------------------------------------------------------------------
    document.querySelectorAll('.js-scroll-contact').forEach((link) => {
        link.addEventListener('click', (e) => {
            const target = document.getElementById('contact');
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'end' });
            }
        });
    });

    document.querySelectorAll('.js-scroll-selected').forEach((link) => {
        link.addEventListener('click', (e) => {
            const target = document.getElementById('selected-work');
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
    });

    document.querySelectorAll('.copy-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const text = btn.dataset.copy;
            if (!text) return;

            let copied = false;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(text);
                    copied = true;
                }
            } catch {
                copied = false;
            }

            if (!copied) {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.setAttribute('readonly', '');
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                try {
                    document.execCommand('copy');
                    copied = true;
                } catch {
                    copied = false;
                }
                document.body.removeChild(ta);
            }

            if (copied) {
                const original = btn.textContent;
                btn.textContent = 'Copied!';
                btn.classList.add('is-copied');
                setTimeout(() => {
                    btn.textContent = original;
                    btn.classList.remove('is-copied');
                }, 1800);
            }
        });
    });

    // -----------------------------------------------------------------------
    // 2. About page — Bonus story accordion
    // -----------------------------------------------------------------------
    const bonusBtn = document.getElementById('buttonbonus');
    const bonusPanel = document.getElementById('bonus-panel');
    if (bonusBtn && bonusPanel) {
        bonusBtn.addEventListener('click', () => {
            const isOpen = bonusPanel.classList.toggle('is-open');
            bonusBtn.setAttribute('aria-expanded', String(isOpen));
        });
    }

    // -----------------------------------------------------------------------
    // 3. Progressive fade-in for gallery thumbnails (never blocks rendering)
    // -----------------------------------------------------------------------
    document.querySelectorAll('.gallery-item img').forEach((img) => {
        if (img.complete && img.naturalWidth > 0) {
            img.classList.add('is-loaded');
        } else {
            img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
            img.addEventListener('error', () => img.classList.add('is-loaded'), { once: true });
        }
    });

    // -----------------------------------------------------------------------
    // 4. Gallery — Balanced Masonry & Fast Lightbox Modal
    // -----------------------------------------------------------------------
    const galleryEl = document.getElementById('galleryGrid');
    if (!galleryEl) return;

    const allItems = Array.from(galleryEl.querySelectorAll('.gallery-item'));
    let lastColCount = 0;

    function getColCount() {
        if (window.innerWidth <= 960) return 2;
        return 3;
    }

    function layoutMasonry(force = false) {
        const colCount = getColCount();
        if (!force && colCount === lastColCount) return;
        lastColCount = colCount;

        // Build balanced columns using aspect ratios so order flows naturally left-to-right
        galleryEl.classList.add('is-masonry');
        galleryEl.innerHTML = '';

        const cols = [];
        const heights = new Array(colCount).fill(0);
        for (let i = 0; i < colCount; i++) {
            const col = document.createElement('div');
            col.className = 'masonry-col';
            cols.push(col);
            galleryEl.appendChild(col);
        }

        allItems.forEach((item) => {
            let shortestIdx = 0;
            for (let i = 1; i < colCount; i++) {
                if (heights[i] < heights[shortestIdx]) shortestIdx = i;
            }
            cols[shortestIdx].appendChild(item);

            const img = item.querySelector('img');
            const w = Number(img?.getAttribute('width')) || 1;
            const h = Number(img?.getAttribute('height')) || 1;
            heights[shortestIdx] += h / w + 0.08;
        });
    }

    layoutMasonry(true);

    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => layoutMasonry(false), 120);
    });

    // --- Lightbox Modal ---
    const modal = document.getElementById('myModal');
    const modalImage = document.getElementById('modalImage');
    const modalSpinner = document.getElementById('modalSpinner');
    const modalText = document.getElementById('modalText');
    const modalHint = document.getElementById('modalHint');
    const closeButton = document.getElementById('closeButton');
    const prevButton = document.getElementById('prevButton');
    const nextButton = document.getElementById('nextButton');
    const subControls = document.getElementById('subControls');
    const prevSubBtn = document.getElementById('prevSubBtn');
    const nextSubBtn = document.getElementById('nextSubBtn');
    const dotContainer = document.getElementById('dotContainer');
    const slideCounter = document.getElementById('slideCounter');

    const preloadedUrls = new Set();
    let currentVisiblePos = 0;
    let currentSubIdx = 0;
    let currentSubImages = [];
    let loadToken = 0;
    let spinnerTimer = null;
    let lastFocusedEl = null;
    let touchStartX = 0;
    let touchStartY = 0;

    function preloadImage(url) {
        if (!url || preloadedUrls.has(url)) return;
        preloadedUrls.add(url);
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
    }

    function getItemImages(item) {
        try {
            const parsed = JSON.parse(item.dataset.images || '[]');
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch {
            // fallback to img src
        }
        const img = item.querySelector('img');
        return img ? [img.src] : [];
    }

    function displayImage(fullUrl, immediateThumbUrl) {
        const token = ++loadToken;
        clearTimeout(spinnerTimer);

        // If already cached/preloaded, swap right away
        if (preloadedUrls.has(fullUrl)) {
            modalSpinner.classList.remove('is-visible');
            modalImage.classList.remove('is-loading');
            modalImage.src = fullUrl;
            return;
        }

        // Show thumbnail right away if provided so modal opens with zero blank flash
        if (immediateThumbUrl) {
            modalImage.src = immediateThumbUrl;
        }
        modalImage.classList.add('is-loading');
        spinnerTimer = setTimeout(() => {
            if (token === loadToken) modalSpinner.classList.add('is-visible');
        }, 160);

        const loader = new Image();
        loader.decoding = 'async';
        loader.onload = () => {
            preloadedUrls.add(fullUrl);
            if (token !== loadToken) return;
            clearTimeout(spinnerTimer);
            modalSpinner.classList.remove('is-visible');
            modalImage.src = fullUrl;
            modalImage.classList.remove('is-loading');
        };
        loader.onerror = () => {
            if (token !== loadToken) return;
            clearTimeout(spinnerTimer);
            modalSpinner.classList.remove('is-visible');
            modalImage.classList.remove('is-loading');
        };
        loader.src = fullUrl;
    }

    function renderDots() {
        dotContainer.innerHTML = '';
        currentSubImages.forEach((_, i) => {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'dot' + (i === currentSubIdx ? ' active' : '');
            dot.setAttribute('aria-label', `Slide ${i + 1} of ${currentSubImages.length}`);
            dot.addEventListener('click', () => {
                currentSubIdx = i;
                updateSubSlide();
            });
            dotContainer.appendChild(dot);
        });
    }

    function updateSubSlide(immediateThumbUrl = null) {
        const targetUrl = currentSubImages[currentSubIdx];
        displayImage(targetUrl, immediateThumbUrl);

        if (currentSubImages.length > 1) {
            slideCounter.textContent = `${currentSubIdx + 1} / ${currentSubImages.length}`;
            Array.from(dotContainer.children).forEach((dot, i) => {
                dot.classList.toggle('active', i === currentSubIdx);
            });
            // Preload adjacent slides inside this project
            preloadImage(currentSubImages[(currentSubIdx + 1) % currentSubImages.length]);
            preloadImage(currentSubImages[(currentSubIdx - 1 + currentSubImages.length) % currentSubImages.length]);
        }
    }

    function openModalByItem(item, pushHash = true) {
        currentVisiblePos = Math.max(0, allItems.indexOf(item));
        currentSubImages = getItemImages(item);
        currentSubIdx = 0;

        const thumbImg = item.querySelector('img');
        modalImage.alt = thumbImg?.alt || item.dataset.title || '';
        modalText.innerHTML = item.dataset.description || '';

        if (currentSubImages.length > 1) {
            subControls.hidden = false;
            renderDots();
            modalHint.textContent = window.innerWidth <= 768
                ? 'Swipe ←/→ for slides · Swipe ↑/↓ for artworks'
                : '←/→ projects · ↑/↓ slides · Esc close';
        } else {
            subControls.hidden = true;
            modalHint.textContent = window.innerWidth <= 768
                ? 'Swipe ↑/↓ for artworks'
                : '←/→ projects · Esc close';
        }

        const wasClosed = modal.hidden;
        if (wasClosed) {
            lastFocusedEl = document.activeElement;
            modal.hidden = false;
            document.body.classList.add('modal-open');
        }

        updateSubSlide(thumbImg?.currentSrc || thumbImg?.src || null);

        // Preload cover images of adjacent projects for snappy left/right navigation
        if (allItems.length > 1) {
            const nextItem = allItems[(currentVisiblePos + 1) % allItems.length];
            const prevItem = allItems[(currentVisiblePos - 1 + allItems.length) % allItems.length];
            preloadImage(getItemImages(nextItem)[0]);
            preloadImage(getItemImages(prevItem)[0]);
        }

        const hash = `#image-${item.dataset.index}`;
        if (pushHash && window.location.hash !== hash) {
            if (wasClosed) {
                history.pushState({ modalOpen: true }, '', hash);
            } else {
                history.replaceState({ modalOpen: true }, '', hash);
            }
        }
    }

    function closeModal(fromPopState = false) {
        if (modal.hidden) return;
        clearTimeout(spinnerTimer);
        modal.hidden = true;
        document.body.classList.remove('modal-open');
        if (!fromPopState && window.location.hash.startsWith('#image-')) {
            history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
            lastFocusedEl.focus();
        }
    }

    function stepProject(delta) {
        if (allItems.length <= 1) return;
        const nextPos = (currentVisiblePos + delta + allItems.length) % allItems.length;
        openModalByItem(allItems[nextPos], true);
    }

    function stepSubSlide(delta) {
        if (currentSubImages.length <= 1) return;
        currentSubIdx = (currentSubIdx + delta + currentSubImages.length) % currentSubImages.length;
        updateSubSlide();
    }

    // Event delegation on gallery container (works across masonry re-layouts)
    galleryEl.addEventListener('click', (e) => {
        const item = e.target.closest('.gallery-item');
        if (item) openModalByItem(item, true);
    });

    closeButton.addEventListener('click', () => closeModal(false));
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(false);
    });
    prevButton.addEventListener('click', () => stepProject(-1));
    nextButton.addEventListener('click', () => stepProject(1));
    prevSubBtn.addEventListener('click', () => stepSubSlide(-1));
    nextSubBtn.addEventListener('click', () => stepSubSlide(1));

    // Touch gestures inside modal: horizontal = slides, vertical = artworks
    modal.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });

    modal.addEventListener('touchend', (e) => {
        const diffX = e.changedTouches[0].screenX - touchStartX;
        const diffY = e.changedTouches[0].screenY - touchStartY;
        if (Math.abs(diffX) > Math.abs(diffY)) {
            if (Math.abs(diffX) > 45) stepSubSlide(diffX > 0 ? -1 : 1);
        } else if (Math.abs(diffY) > 45) {
            stepProject(diffY > 0 ? -1 : 1);
        }
    }, { passive: true });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (modal.hidden) return;
        switch (e.key) {
            case 'Escape':
                e.preventDefault();
                closeModal(false);
                break;
            case 'ArrowLeft':
                e.preventDefault();
                stepProject(-1);
                break;
            case 'ArrowRight':
                e.preventDefault();
                stepProject(1);
                break;
            case 'ArrowUp':
                e.preventDefault();
                stepSubSlide(-1);
                break;
            case 'ArrowDown':
                e.preventDefault();
                stepSubSlide(1);
                break;
        }
    });

    // Browser Back button closes modal cleanly
    window.addEventListener('popstate', () => {
        const hash = window.location.hash;
        if (hash.startsWith('#image-')) {
            const id = hash.slice(1);
            const target = allItems.find((el) => el.id === id);
            if (target) openModalByItem(target, false);
        } else {
            closeModal(true);
        }
    });

    // Open deep-linked project on initial load
    if (window.location.hash.startsWith('#image-')) {
        const id = window.location.hash.slice(1);
        const target = allItems.find((el) => el.id === id);
        if (target) openModalByItem(target, false);
    }
});
