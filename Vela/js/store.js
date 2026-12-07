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
import { DEFAULT_CATEGORIES, DEFAULT_PROFILE } from './config.js';

export async function getUserProfile(uid) {
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return { ...DEFAULT_PROFILE, ...snap.data() };
  await setDoc(ref, DEFAULT_PROFILE, { merge: true });
  return { ...DEFAULT_PROFILE };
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
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export function createCategory(uid, name, color) {
  return addDoc(collection(db, 'users', uid, 'categories'), {
    name: name.trim(),
    color,
    isDefault: false
  });
}

export function removeCategory(uid, categoryId) {
  return deleteDoc(doc(db, 'users', uid, 'categories', categoryId));
}

export function subscribeItems(uid, callback) {
  const q = query(collection(db, 'users', uid, 'items'), orderBy('startDate'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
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

export function subscribeHabits(uid, callback) {
  const q = query(collection(db, 'users', uid, 'habits'), orderBy('createdAt'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export function saveHabit(uid, habitId, data) {
  if (habitId) {
    return updateDoc(doc(db, 'users', uid, 'habits', habitId), data);
  }
  return addDoc(collection(db, 'users', uid, 'habits'), data);
}

export function removeHabit(uid, habitId) {
  return deleteDoc(doc(db, 'users', uid, 'habits', habitId));
}

export function subscribeTimetable(uid, callback) {
  const q = query(collection(db, 'users', uid, 'timetable'), orderBy('startTime'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export function saveTimetableSlot(uid, slotId, data) {
  if (slotId) {
    return updateDoc(doc(db, 'users', uid, 'timetable', slotId), data);
  }
  return addDoc(collection(db, 'users', uid, 'timetable'), data);
}

export function removeTimetableSlot(uid, slotId) {
  return deleteDoc(doc(db, 'users', uid, 'timetable', slotId));
}
