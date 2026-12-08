import { setImage } from './common.js';
import { mensTimeline, womensTimeline, exhibitById } from '../data/catalog.js';

export function setupTimeline() {
    const tracks = { men: mensTimeline, women: womensTimeline };
    document.querySelectorAll('[data-timeline]').forEach(region => {
        connectTimeline(region, tracks[region.dataset.timeline]);
    });
}

function connectTimeline(region, track) {
    const range = region.querySelector('[data-timeline-range]');
    const play = region.querySelector('[data-timeline-play]');
    const prev = region.querySelector('[data-timeline-prev]');
    const next = region.querySelector('[data-timeline-next]');
    const stops = [...region.querySelectorAll('[data-timeline-stop]')];
    const link = region.querySelector('[data-timeline-link]');
    const reference = region.querySelector('[data-timeline-reference]');
    let image = region.querySelector('[data-timeline-image]');
    const date = region.querySelector('[data-timeline-date]');
    const title = region.querySelector('[data-timeline-title]');
    const description = region.querySelector('[data-timeline-description]');
    const context = region.querySelector('[data-timeline-context]');
    const material = region.querySelector('[data-timeline-material]');
    const caption = region.querySelector('[data-timeline-caption]');
    const media = image.parentElement;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const last = track.length - 1;
    let timer;
    let current = -1;
    let outgoing;
    let imageRequest = 0;

    function showPhoto(piece) {
        const request = ++imageRequest;
        const label = `${piece.title} · ${piece.date}`;
        if (image.getAttribute('src') === piece.photo.url) {
            caption.textContent = label;
            return;
        }

        const nextImage = image.cloneNode(false);
        nextImage.loading = 'eager';
        setImage(nextImage, piece.photo, piece.alt);
        nextImage.decode().then(() => {
            if (request !== imageRequest) return;
            if (reducedMotion.matches) {
                outgoing?.remove();
                image.replaceWith(nextImage);
            } else {
                outgoing?.remove();
                const previous = image;
                outgoing = previous;
                previous.removeAttribute('data-timeline-image');
                previous.setAttribute('aria-hidden', 'true');
                previous.classList.add('timeline__image--outgoing');
                media.append(nextImage);
                const transition = nextImage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 230, easing: 'ease-out' });
                transition.finished.then(() => previous.remove(), () => previous.remove());
            }
            image = nextImage;
            caption.textContent = label;
        }).catch(() => {
            if (request === imageRequest) {
                caption.textContent = 'Фото выбранного экспоната недоступно. Его карточка открывается по ссылке.';
            }
        });
    }

    function show(position) {
        const progress = Math.min(last, Math.max(0, position));
        range.value = String(progress);
        range.style.setProperty('--timeline-progress', `${progress / last * 100}%`);
        const index = Math.round(progress);
        if (current === index) return;
        current = index;
        const era = track[current];
        const piece = exhibitById[era.exhibit];
        range.setAttribute('aria-valuetext', era.date);
        date.textContent = era.date;
        title.textContent = era.title;
        description.textContent = era.text;
        context.textContent = era.context;
        material.textContent = piece.material;
        showPhoto(piece);
        link.href = `archive.html#${piece.id}`;
        reference.hidden = !piece.reference;
        if (piece.reference) {
            reference.textContent = piece.reference.label;
            reference.href = piece.reference.url;
        }
        prev.disabled = current === 0;
        next.disabled = current === last;
        stops.forEach((stop, i) => stop.setAttribute('aria-pressed', String(i === current)));
    }

    function stopPlayback() {
        clearInterval(timer);
        timer = undefined;
        play.textContent = 'Автопоказ';
        play.setAttribute('aria-pressed', 'false');
    }

    function select(index) {
        stopPlayback();
        show(index);
    }

    range.addEventListener('input', () => select(Number(range.value)));
    range.addEventListener('keydown', event => {
        const positions = {
            ArrowLeft: current - 1, ArrowDown: current - 1, PageDown: current - 1,
            ArrowRight: current + 1, ArrowUp: current + 1, PageUp: current + 1,
            Home: 0, End: last,
        };
        if (!Object.hasOwn(positions, event.key)) return;
        event.preventDefault();
        select(positions[event.key]);
    });
    prev.addEventListener('click', () => select(current - 1));
    next.addEventListener('click', () => select(current + 1));
    stops.forEach((stop, i) => stop.addEventListener('click', () => select(i)));
    play.addEventListener('click', () => {
        if (timer !== undefined) {
            stopPlayback();
            return;
        }
        if (current === last) show(0);
        play.textContent = 'Пауза';
        play.setAttribute('aria-pressed', 'true');
        timer = setInterval(() => {
            show(current + 1);
            if (current === last) stopPlayback();
        }, 5800);
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopPlayback();
    });
    show(Number(range.value));
}

export function setupComparison() {
    const region = document.querySelector('[data-comparison]');
    if (!region) return;
    region.querySelectorAll('[data-compare-select]').forEach(select => {
        const panel = select.closest('[data-compare-panel]');
        select.addEventListener('change', () => {
            const piece = exhibitById[select.value];
            setImage(panel.querySelector('img'), piece.photo, piece.alt);
            panel.querySelector('figcaption').textContent = `${piece.title} · ${piece.date}`;
            panel.querySelector('[data-compare-detail]').textContent = piece.feature;
        });
    });
}
