/**
 * STORY ROOMS in the book - the link with the textbook (loaded FIRST, before progress.js).
 * The page opens inside the book (core/pupil-links.js: a full-screen frame on top of the page), so it can talk to window.parent.book:
 *  - the lists of stories unlocked / conquered live in the pupil's saved answers of the book (keys sr-solved, sr-conquered), which
 *    cloud.js keeps in the account when the pupil is signed in. The copy in this page's localStorage is rebuilt from the book at every
 *    opening, so on a shared school computer the next pupil never inherits the stories of the previous one.
 *  - every pupil is "Pro" here: a conquered story does not come back in the room, and can be read again.
 *  - [data-bk="close"] closes the frame.
 * Opened alone (not in the book) it keeps its lists in localStorage only.
 */
(() => {
  let parentBook = null;
  try { parentBook = window.parent !== window && window.parent.book && window.parent.book.getSaved ? window.parent.book : null; } catch (e) { parentBook = null; }
  const KEYS = { 'soliterary-solved': 'sr-solved', 'soliterary-conquered': 'sr-conquered' };
  const arr = v => { try { const a = JSON.parse(v); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* no storage: fine */ } };

  if (parentBook) {
    const saved = parentBook.getSaved();
    Object.entries(KEYS).forEach(([local, key]) => set(local, JSON.stringify(arr(saved[key]))));
  }
  set('soliterary-pro', '1');

  // write the lists back into the book (and so into the cloud)
  const push = () => {
    if (!parentBook) return;
    Object.entries(KEYS).forEach(([local, key]) => {
      let mine = []; try { mine = arr(localStorage.getItem(local)); } catch (e) { /* fine */ }
      const old = arr(parentBook.getSaved()[key]);
      const all = [...new Set([...old, ...mine])];
      if (all.length !== old.length) parentBook.setKey(key, JSON.stringify(all));
    });
  };
  window.addEventListener('soliterary:solved', push);
  window.addEventListener('soliterary:conquered', push);

  const close = () => {
    try { if (window.parent !== window && window.parent.closeStoryRoom) { window.parent.closeStoryRoom(); return; } } catch (e) { /* fine */ }
    history.length > 1 ? history.back() : window.close();
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-bk="close"]')) close(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && !document.getElementById('trophy')) close(); });

  window.BookLink = { signed: () => !!(parentBook && parentBook.signedIn && parentBook.signedIn()), embedded: !!parentBook };
})();
