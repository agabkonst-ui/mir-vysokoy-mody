(() => {
    const entry = document.createElement('script');
    const openedFromDisk = location.protocol === 'file:';

    // Browsers allow a classic script here when module imports are blocked on file URLs.
    if (!openedFromDisk) entry.type = 'module';
    entry.src = new URL(openedFromDisk ? 'main-local.js' : 'main.js', document.currentScript.src).href;
    document.head.append(entry);
})();
