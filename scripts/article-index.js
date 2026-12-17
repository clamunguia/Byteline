import { prepareArticle } from './utils.js';

/**
 * The articles in the query index (/query-index.json), fetched once per page and shared by
 * every block that needs them (search, article-list).
 */

export const ARTICLE_INDEX = '/query-index.json';
const ARTICLE_PREFIX = '/articles/';
const cache = new Map();

/**
 * @param {string} [url] index URL
 * @returns {Promise<object[]>} prepared articles (see prepareArticle in utils.js)
 */
export function loadArticles(url = ARTICLE_INDEX) {
  if (!cache.has(url)) {
    const promise = fetch(url)
      .then((resp) => {
        if (!resp.ok) throw new Error(`index request failed: ${resp.status}`);
        return resp.json();
      })
      .then((json) => (json.data || [])
        .filter((row) => row.path?.startsWith(ARTICLE_PREFIX) && row.title)
        .map(prepareArticle))
      .catch((error) => {
        cache.delete(url); // a later call can retry
        throw error;
      });
    cache.set(url, promise);
  }
  return cache.get(url);
}
