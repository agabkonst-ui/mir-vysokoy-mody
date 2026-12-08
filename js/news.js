export function setupNews() {
    const news = document.querySelector('[data-news]');
    if (!news) return;

    const filters = news.querySelector('[data-news-filters]');
    const buttons = [...filters.querySelectorAll('[data-news-filter]')];
    const articles = [...news.querySelectorAll('[data-news-item]')];
    const count = news.querySelector('[data-news-count]');

    function showCategory(category) {
        let visible = 0;
        for (const article of articles) {
            article.hidden = category !== 'all' && article.dataset.newsItem !== category;
            if (!article.hidden) visible += 1;
        }
        buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.newsFilter === category)));
        count.textContent = `Материалов: ${visible} из ${articles.length}.`;
    }

    buttons.forEach(button => button.addEventListener('click', () => showCategory(button.dataset.newsFilter)));
    showCategory('all');
    filters.hidden = false;
}
