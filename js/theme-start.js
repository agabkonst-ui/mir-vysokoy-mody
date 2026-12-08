try {
    const savedTheme = localStorage.getItem('mvm.theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
        document.documentElement.dataset.theme = savedTheme;
    }
} catch {
    // The styles use the system preference when browser storage is unavailable.
}
