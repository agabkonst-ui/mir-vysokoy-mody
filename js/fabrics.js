export function setupFabrics() {
    document.querySelectorAll('[data-fabric-card]').forEach(card => {
        const toggle = card.querySelector('[data-fabric-toggle]');
        let pinned = false;
        let hovered = false;

        card.addEventListener('pointerenter', event => {
            if (event.pointerType !== 'mouse') return;
            hovered = true;
            card.open = true;
        });
        card.addEventListener('pointerleave', event => {
            if (event.pointerType !== 'mouse') return;
            hovered = false;
            if (!pinned && !toggle.matches(':focus-visible')) card.open = false;
        });
        toggle.addEventListener('focus', () => {
            if (toggle.matches(':focus-visible')) card.open = true;
        });
        toggle.addEventListener('blur', () => {
            if (!pinned && !hovered) card.open = false;
        });
        toggle.addEventListener('click', event => {
            event.preventDefault();
            pinned = !pinned;
            card.open = pinned;
        });
        card.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || !card.open) return;
            pinned = false;
            card.open = false;
        });
    });
}
