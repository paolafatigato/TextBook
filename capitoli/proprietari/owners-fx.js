/* Owners: small easter eggs, digital book only (the CSS hides the bubbles in print).
   - click the animal with the pen (Pippi) on the Saxon genitive page: it jumps and says a rule
   - click the table with the face: it wobbles and complains about its legs
   - click "its" in the table of possessive adjectives: the IT vs IT'S box shakes
   Nothing is saved and nothing is needed to do the exercises. */
(() => {
  const PIPPI = ["That's Pippi's pen!", "People first: Pippi's, not the pen of Pippi.", "The owner comes first!", "Pippi's pen, my dog's eyes…"];
  const TABLE = ["The table's legs? No! The legs of the table!", "Things take “of”: the legs of the table.", "Ouch! Not the table's legs!"];
  let n = 0;
  const bubble = (page, text, x, y, w) => {
    page.querySelectorAll('.oc-bubble').forEach(b => b.remove());
    const b = document.createElement('p');
    b.className = 'oc-bubble abs';
    b.setAttribute('role', 'status');
    b.style.cssText = `--x:${x};--y:${y};--w:${w}`;
    b.textContent = text;
    page.appendChild(b);
    setTimeout(() => b.remove(), 3200);
  };
  const play = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  document.addEventListener('click', e => {
    const pippi = e.target.closest('.oc-pippi');
    const table = e.target.closest('.oc-table');
    const its = e.target.closest('.own-ch .tb-card td:nth-child(2)');
    if (pippi) { play(pippi, 'oc-jump'); bubble(pippi.closest('.page'), PIPPI[n++ % PIPPI.length], 50, 3, 30); }
    else if (table) { play(table, 'oc-wobble'); bubble(table.closest('.page'), TABLE[n++ % TABLE.length], 12, 86, 34); }
    else if (its && its.textContent.trim() === 'its') {
      const page = its.closest('.page');
      const box = page.querySelector('.vs-box'); if (box) play(box, 'oc-shake');
      bubble(page, "its ≠ it's — no apostrophe for possession!", 50, 60, 36);
    }
  });
})();
