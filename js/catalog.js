import { exhibits, exhibitById } from '../data/catalog.js';
import { setImage } from './common.js';

const storageKey = 'mvm.saved';

function readSaved(value) {
    try {
        const ids = JSON.parse(value ?? '[]');
        return new Set(Array.isArray(ids) ? ids.filter(id => Object.hasOwn(exhibitById, id)) : []);
    } catch {
        return new Set();
    }
}

function loadSaved() {
    try {
        return readSaved(localStorage.getItem(storageKey));
    } catch {
        return new Set();
    }
}

export function setupCatalog() {
    const saved = loadSaved();
    const list = document.querySelector('[data-saved-list]');
    const empty = document.querySelector('[data-saved-empty]');
    const template = document.querySelector('[data-saved-template]');
    const status = document.querySelector('[data-site-status]');
    const dialog = document.querySelector('[data-exhibit-dialog]');
    const dialogSave = dialog.querySelector('[data-save]');
    let trigger;

    function updateControls() {
        document.querySelectorAll('[data-saved-count]').forEach(node => {
            node.textContent = String(saved.size);
            node.hidden = saved.size === 0;
        });
        document.querySelectorAll('[data-save]').forEach(button => {
            const selected = saved.has(button.dataset.id);
            button.setAttribute('aria-pressed', String(selected));
            button.textContent = button.hasAttribute('data-remove') ? 'Удалить' : selected ? 'В подборке' : 'Сохранить';
        });
    }

    function drawCollection() {
        if (!list) return;
        list.replaceChildren();
        empty.hidden = saved.size > 0;
        for (const id of saved) {
            const piece = exhibitById[id];
            if (!piece) continue;
            const card = template.content.cloneNode(true);
            const img = card.querySelector('img');
            setImage(img, piece.photo, piece.alt);
            card.querySelector('[data-title]').textContent = piece.title;
            card.querySelector('[data-date]').textContent = piece.date;
            card.querySelectorAll('[data-save], [data-open-exhibit]').forEach(button => button.dataset.id = id);
            list.append(card);
        }
    }

    function updateSaved(id, button) {
        if (!Object.hasOwn(exhibitById, id)) return;
        const nextControl = button.hasAttribute('data-remove')
            ? button.closest('article').nextElementSibling?.querySelector('[data-remove]')?.dataset.id
            : null;
        const restoringCollectionFocus = button.hasAttribute('data-remove');
        const wasSaved = saved.delete(id);
        if (!wasSaved) saved.add(id);
        let warning = '';
        try {
            localStorage.setItem(storageKey, JSON.stringify([...saved]));
        } catch {
            warning = ' Браузер ограничил сохранение между страницами.';
        }
        drawCollection();
        updateControls();
        if (restoringCollectionFocus) {
            const nextButton = [...list.querySelectorAll('[data-remove]')].find(item => item.dataset.id === nextControl);
            (nextButton ?? list.querySelector('[data-remove]') ?? empty.querySelector('a')).focus();
        }
        status.textContent = (wasSaved ? 'Удалено из подборки.' : 'Добавлено в подборку.') + warning;
    }

    function openExhibit(id, opener) {
        const piece = Object.hasOwn(exhibitById, id) ? exhibitById[id] : null;
        if (!piece) return;
        trigger = opener;
        const viewControls = dialog.querySelector('[data-dialog-views]');
        const photos = [piece.photo, ...piece.views];
        const setView = (photo, selected) => {
            setImage(dialog.querySelector('img'), photo, photo.label);
            dialog.querySelector('[data-dialog-credit]').textContent = `${photo.credit} · ${photo.license}`;
            dialog.querySelector('[data-dialog-source]').href = photo.source;
            [...viewControls.children].forEach((button, index) => {
                button.setAttribute('aria-pressed', String(index === selected));
            });
        };
        viewControls.replaceChildren();
        viewControls.hidden = photos.length < 2;
        if (!viewControls.hidden) {
            photos.forEach((photo, index) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'button button--outline';
                button.textContent = ['Общий вид', 'Ракурс 2', 'Деталь'][index] ?? `Вид ${index + 1}`;
                button.title = photo.label;
                button.addEventListener('click', () => setView(photo, index));
                viewControls.append(button);
            });
        }
        setView(piece.photo, 0);
        dialog.querySelector('[data-dialog-era]').textContent = piece.date;
        dialog.querySelector('[data-dialog-title]').textContent = piece.title;
        dialog.querySelector('[data-dialog-material]').textContent = piece.material;
        dialog.querySelector('[data-dialog-context]').textContent = piece.notes.context;
        dialog.querySelector('[data-dialog-construction]').textContent = piece.notes.construction;
        dialog.querySelector('[data-dialog-detail]').textContent = piece.notes.detail;
        const reference = dialog.querySelector('[data-dialog-reference]');
        reference.hidden = !piece.reference;
        if (piece.reference) {
            reference.textContent = piece.reference.label;
            reference.href = piece.reference.url;
        }
        const anatomy = dialog.querySelector('[data-dialog-anatomy]');
        anatomy.hidden = !piece.anatomyLink;
        if (piece.anatomyLink) anatomy.href = piece.anatomyLink;
        else anatomy.removeAttribute('href');
        dialogSave.dataset.id = id;
        updateControls();
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
    }

    dialog.addEventListener('click', event => {
        if (event.target === dialog) {
            const rect = dialog.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right ||
                event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
        }
    });
    dialog.addEventListener('close', () => {
        if (trigger?.isConnected && !trigger.closest('[hidden]')) trigger.focus({ preventScroll: true });
        else list?.querySelector('[data-open-exhibit]')?.focus();
        if (list && saved.size === 0) empty.querySelector('a').focus();
    });
    document.addEventListener('click', event => {
        const save = event.target.closest('button[data-save]');
        if (save) updateSaved(save.dataset.id, save);

        const opener = event.target.closest('[data-open-exhibit]');
        if (!opener) return;
        if (opener.matches('a')) {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
        }
        openExhibit(opener.dataset.id, opener);
    });

    window.addEventListener('storage', event => {
        if (event.key !== storageKey) return;
        saved.clear();
        readSaved(event.newValue).forEach(id => saved.add(id));
        drawCollection();
        updateControls();
    });

    drawCollection();
    updateControls();
    const archive = document.querySelector('[data-archive-filter]');
    if (archive) {
        setupFilters(archive);
        const openByHash = () => {
            let id;
            try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
            if (!Object.hasOwn(exhibitById, id)) {
                if (dialog.open) dialog.close();
                return;
            }
            const card = document.getElementById(id);
            if (card?.hidden) {
                archive.reset();
                archive.dispatchEvent(new Event('input'));
            }
            openExhibit(id, card?.querySelector('[data-open-exhibit]'));
        };
        window.addEventListener('hashchange', openByHash);
        openByHash();
    }
}

function setupFilters(form) {
    const cards = new Map([...document.querySelectorAll('[data-archive-card]')].map(card => [card.id, card]));
    const params = new URLSearchParams(location.search);
    const fields = ['q', 'house', 'era', 'kind'];
    const controls = Object.fromEntries(fields.map(name => [name, form.elements.namedItem(name)]));
    const list = document.querySelector('[data-archive-list]');
    const sort = form.elements.namedItem('sort');
    const feedback = document.querySelector('[data-archive-count]');
    const empty = document.querySelector('[data-archive-empty]');

    fields.forEach(name => {
        if (!params.has(name)) return;
        if (name === 'q' || [...controls[name].options].some(item => item.value === params.get(name))) {
            controls[name].value = params.get(name);
        }
    });
    if (params.get('sort') === 'new') sort.value = 'new';
    const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е');
    const searchable = piece => normalize([
        piece.title, piece.material, piece.houseLabel, piece.text, piece.date, piece.kindLabel, piece.photo.credit,
    ].join(' '));
    const text = new Map(exhibits.map(piece => [piece.id, searchable(piece)]));

    function filter(syncUrl = true) {
        const words = normalize(controls.q.value.trim()).split(/\s+/).filter(Boolean);
        const ordered = sort.value === 'new' ? [...exhibits].reverse() : exhibits;
        let count = 0;
        for (const piece of ordered) {
            const card = cards.get(piece.id);
            const visible = words.every(word => text.get(piece.id).includes(word))
                && ['house', 'era', 'kind'].every(name => !controls[name].value || piece[name] === controls[name].value);
            card.hidden = !visible;
            if (visible) count += 1;
            if (sort.value !== list.dataset.order) list.append(card);
        }
        list.dataset.order = sort.value;
        feedback.textContent = `Экспонатов: ${count} из ${exhibits.length}`;
        empty.hidden = count > 0;
        if (!syncUrl) return;
        const updated = new URLSearchParams(new FormData(form));
        [...updated].forEach(([name, value]) => { if (!value || value === 'old') updated.delete(name); });
        const search = updated.toString();
        const target = location.pathname + (search ? `?${search}` : '') + location.hash;
        history.replaceState(null, '', target);
    }

    form.addEventListener('input', () => filter());
    form.addEventListener('submit', event => { event.preventDefault(); filter(); });
    form.addEventListener('reset', () => setTimeout(filter, 0));
    filter(false);
}
