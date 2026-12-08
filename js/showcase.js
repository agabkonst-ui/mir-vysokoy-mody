export function setupShowcase() {
    const region = document.querySelector('[data-showcase]');
    if (!region) return;

    const track = region.querySelector('[data-showcase-track]');
    const previous = region.querySelector('[data-showcase-prev]');
    const next = region.querySelector('[data-showcase-next]');
    const status = region.querySelector('[data-showcase-status]');
    const slides = [...track.querySelectorAll('[data-showcase-slide]')];
    if (slides.length < 2) return;

    const links = slides.map(slide => slide.querySelector('a'));
    const first = 1;
    const last = slides.length;

    function makeWrapFrame(slide) {
        const clone = slide.cloneNode(true);
        clone.removeAttribute('data-showcase-slide');
        clone.setAttribute('data-showcase-clone', '');
        clone.setAttribute('aria-hidden', 'true');
        clone.inert = true;
        clone.querySelector('a').tabIndex = -1;
        clone.querySelector('img').removeAttribute('fetchpriority');
        return clone;
    }

    const leading = makeWrapFrame(slides.at(-1));
    const trailing = makeWrapFrame(slides[0]);
    track.prepend(leading);
    track.append(trailing);
    const frames = [leading, ...slides, trailing];
    const supportsScrollEnd = 'onscrollend' in track;
    let requested = null;
    let scrollTimer;

    function nearestFrame() {
        return frames.reduce((nearest, frame, index) => {
            return Math.abs(frame.offsetLeft - track.scrollLeft) < Math.abs(frames[nearest].offsetLeft - track.scrollLeft)
                ? index : nearest;
        }, 0);
    }

    function realFrame(index) {
        if (index < first) return last;
        if (index > last) return first;
        return index;
    }

    function syncControls(index) {
        const number = realFrame(index);
        const label = `${number} из ${slides.length}`;
        if (status.textContent !== label) status.textContent = label;
        links.forEach((link, slideIndex) => { link.tabIndex = slideIndex === number - 1 ? 0 : -1; });
    }

    function jumpTo(index) {
        track.scrollTo({ left: frames[index].offsetLeft, behavior: 'instant' });
    }

    function settleScroll() {
        const index = nearestFrame();
        if (Math.abs(frames[index].offsetLeft - track.scrollLeft) > 2) return;
        if (requested !== null && requested !== index) return;

        requested = null;
        const real = realFrame(index);
        if (index !== real) jumpTo(real);
        syncControls(real);
    }

    function moveTo(index) {
        requested = index;
        track.scrollTo({ left: frames[index].offsetLeft });
        settleScroll();
    }

    function moveBy(step) {
        const current = requested ?? nearestFrame();
        const destination = current + step;
        if (destination < 0 || destination >= frames.length) {
            // A second click already passed the duplicate, so continue from its real slide.
            const real = realFrame(current);
            jumpTo(real);
            moveTo(real + step);
            return;
        }
        moveTo(destination);
    }

    previous.addEventListener('click', () => moveBy(-1));
    next.addEventListener('click', () => moveBy(1));
    track.addEventListener('scroll', () => {
        syncControls(nearestFrame());
        if (!supportsScrollEnd) {
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(settleScroll, 160);
        }
    }, { passive: true });
    track.addEventListener('scrollend', settleScroll);

    function resumeNativeScrolling() {
        requested = null;
    }

    track.addEventListener('pointerdown', resumeNativeScrolling);
    track.addEventListener('wheel', resumeNativeScrolling, { passive: true });
    track.addEventListener('keydown', event => {
        if (event.target !== track) return;
        switch (event.key) {
            case 'ArrowLeft':
                moveBy(-1);
                break;
            case 'ArrowRight':
                moveBy(1);
                break;
            case 'Home':
                moveTo(first);
                break;
            case 'End':
                moveTo(last);
                break;
            default:
                return;
        }
        event.preventDefault();
    });

    jumpTo(first);
    syncControls(first);
    previous.hidden = false;
    next.hidden = false;
    status.hidden = false;
}
