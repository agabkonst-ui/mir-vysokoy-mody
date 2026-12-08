export function setupHeader() {
    const toggle = document.querySelector('[data-menu-toggle]');
    const menu = document.getElementById('site-nav');
    const mobile = matchMedia('(max-width: 800px)');
    const setMenu = open => {
        menu.hidden = mobile.matches && !open;
        toggle.setAttribute('aria-expanded', String(open));
    };

    setMenu(false);
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') === 'false'));
    mobile.addEventListener('change', () => {
        setMenu(false);
        if (menu.hidden && menu.contains(document.activeElement)) toggle.focus();
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
            setMenu(false);
            toggle.focus();
        }
    });

    const themeButton = document.querySelector('[data-theme-toggle]');
    const system = matchMedia('(prefers-color-scheme: dark)');
    const root = document.documentElement;
    const darkMode = () => (root.dataset.theme ?? (system.matches ? 'dark' : 'light')) === 'dark';

    function syncThemeButton() {
        themeButton.setAttribute('aria-pressed', String(darkMode()));
        themeButton.title = darkMode() ? 'Включить светлую тему' : 'Включить тёмную тему';
    }

    themeButton.addEventListener('click', () => {
        root.dataset.theme = darkMode() ? 'light' : 'dark';
        try {
            localStorage.setItem('mvm.theme', root.dataset.theme);
        } catch {
            // The current page still uses the selected theme.
        }
        syncThemeButton();
    });
    system.addEventListener('change', syncThemeButton);
    window.addEventListener('storage', event => {
        if (event.key !== 'mvm.theme') return;
        if (event.newValue === 'light' || event.newValue === 'dark') root.dataset.theme = event.newValue;
        else delete root.dataset.theme;
        syncThemeButton();
    });
    syncThemeButton();
}

export function setImage(image, photo, alt) {
    image.alt = alt ?? photo.label;
    image.width = photo.width;
    image.height = photo.height;
    if (photo.small) {
        image.srcset = `${photo.small} ${photo.smallWidth}w, ${photo.url} ${photo.width}w`;
    } else {
        image.removeAttribute('srcset');
    }
    image.src = photo.url;
}
