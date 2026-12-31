// PLACE QUEST - the team race rooms on Firebase (the same project and the same rules as Villain Battle, Grammar Race and Verb Telephone).
// A room is the document duels/<CODE>, made by the teacher's device; every pupil's device writes ONLY its own small document
// duels/<CODE>/players/<id>. The rules in firestore.rules already allow all this: nothing to publish.
// team.js talks to this file through window.QuestOnline.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, onSnapshot,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyCbpLwgIBNQhDj6EZRiNJy-n0rp3kPnVdY',
  authDomain: 'textbook-9601c.firebaseapp.com',
  projectId: 'textbook-9601c',
  storageBucket: 'textbook-9601c.firebasestorage.app',
  messagingSenderId: '354398633560',
  appId: '1:354398633560:web:7446ea659454cfa868942d',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';   // no I and O: they look like 1 and 0
const TTL = 12 * 3600 * 1000;                  // a room older than this is free again
const roomRef = code => doc(db, 'duels', code);
const playerRef = (code, id) => doc(db, 'duels', code, 'players', id);

const clientId = (() => {
  try {
    let id = localStorage.getItem('place-quest-client');
    if (!id) { id = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); localStorage.setItem('place-quest-client', id); }
    return id;
  } catch (e) { return Math.random().toString(36).slice(2); }
})();

window.QuestOnline = {
  clientId,
  async ready() {
    await auth.authStateReady();
    if (!auth.currentUser) await signInAnonymously(auth);
  },
  // cfg = { teams, pcs, goal }
  async createRoom(cfg) {
    await this.ready();
    for (let tries = 0; tries < 8; tries++) {
      const code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
      const old = await getDoc(roomRef(code));
      if (old.exists()) {
        if (Date.now() - (old.data().updated || 0) < TTL) continue;
        await deleteDoc(roomRef(code));        // an old room: it is free again
        try { const old2 = await getDocs(collection(db, 'duels', code, 'players')); await Promise.all(old2.docs.map(d => deleteDoc(d.ref))); } catch (e) { /* the pupils of the old room: team.js ignores them anyway */ }
      }
      const now = Date.now();
      await setDoc(roomRef(code), { code, host: clientId, game: 'pq', created: now, updated: now, cfg, phase: 'wait', startedAt: 0 });
      return code;
    }
    throw new Error('busy');
  },
  async getRoom(code) {
    await this.ready();
    const s = await getDoc(roomRef(code));
    return s.exists() ? s.data() : null;
  },
  // every call waits for the anonymous sign-in: a pupil who comes back to a saved room would otherwise ask before being signed in
  watchRoom(code, cb, err) { return this._watch(() => roomRef(code), s => cb(s.exists() ? s.data() : null), err); },
  async updateRoom(code, patch) { await this.ready(); return updateDoc(roomRef(code), { ...patch, updated: Date.now() }); },
  async setPlayer(code, id, data) { await this.ready(); return setDoc(playerRef(code, id), data, { merge: true }); },
  watchPlayers(code, cb, err) {
    return this._watch(() => collection(db, 'duels', code, 'players'), s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), err);
  },
  _watch(ref, cb, err) {
    let un = () => {}, dead = false;
    this.ready().then(() => { if (!dead) un = onSnapshot(ref(), cb, err); }).catch(e => err && err(e));
    return () => { dead = true; un(); };
  },
};
window.dispatchEvent(new Event('quest-online-ready'));
