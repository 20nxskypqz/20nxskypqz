import {
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  getDocs
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { db } from './firebase.js';
import { DEFAULT_CATEGORIES } from './config.js';

export async function getUserProfile(uid) {
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return snap.data();
  const initial = {
    theme: 'light',
    yearFormat: 'be',
    timeFormat: '24',
    weekStart: 0,
    pinHash: null
  };
  await setDoc(ref, initial, { merge: true });
  return initial;
}

export function updateUserProfile(uid, data) {
  return setDoc(doc(db, 'users', uid), data, { merge: true });
}

export async function ensureDefaultCategories(uid) {
  const colRef = collection(db, 'users', uid, 'categories');
  const snap = await getDocs(colRef);
  if (snap.empty) {
    for (const cat of DEFAULT_CATEGORIES) {
      await addDoc(colRef, cat);
    }
  }
}

export function subscribeCategories(uid, callback) {
  const q = query(collection(db, 'users', uid, 'categories'), orderBy('name'));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(list);
  });
}

export function createCategory(uid, name, color) {
  return addDoc(collection(db, 'users', uid, 'categories'), {
    name: name.trim(),
    color,
    isDefault: false
  });
}

export function subscribeItems(uid, callback) {
  const q = query(collection(db, 'users', uid, 'items'), orderBy('startDate'));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(list);
  });
}

export function saveItem(uid, itemId, data) {
  if (itemId) {
    return updateDoc(doc(db, 'users', uid, 'items', itemId), data);
  }
  return addDoc(collection(db, 'users', uid, 'items'), data);
}

export function removeItem(uid, itemId) {
  return deleteDoc(doc(db, 'users', uid, 'items', itemId));
}
