export function setupAtelier() {
    const anatomy = document.querySelector('[data-anatomy]');
    if (anatomy) setupAnatomy(anatomy);
}

function setupAnatomy(anatomy) {
    const picker = anatomy.querySelector('[data-anatomy-picker]');
    const topics = new Map([...anatomy.querySelectorAll('[data-anatomy-piece]')].map(topic => [topic.id, topic]));

    function showTopic(id) {
        picker.value = id;
        topics.forEach((topic, key) => { topic.hidden = key !== id; });
    }

    function followAnchor() {
        const id = location.hash.slice(1);
        const exhibit = document.getElementById(id);
        if (exhibit?.hasAttribute('data-anatomy-exhibit')) {
            exhibit.open = true;
            exhibit.scrollIntoView();
            return;
        }
        if (!topics.has(id)) return;
        showTopic(id);
        topics.get(id).scrollIntoView();
    }

    picker.addEventListener('change', () => {
        showTopic(picker.value);
        history.replaceState(history.state, '', `#${picker.value}`);
    });
    window.addEventListener('hashchange', followAnchor);
    showTopic(picker.value);
    anatomy.querySelector('[data-anatomy-controls]').hidden = false;
    followAnchor();
}
