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
  type Unsubscribe
} from 'firebase/firestore';
import { db } from './firebase';
import { DEFAULT_PROFILE } from './config';
import type {
  UserProfile,
  Category,
  VelaItem,
  Habit,
  TimetableSlot,
  Subject,
  TodoList,
  TodoItem,
  StudyLog,
  PublicTimetableWidgetPayload
} from '@/types/vela';

export async function getUserProfile(uid: string): Promise<UserProfile> {
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return { ...DEFAULT_PROFILE, ...(snap.data() as Partial<UserProfile>) };
  await setDoc(ref, DEFAULT_PROFILE, { merge: true });
  return { ...DEFAULT_PROFILE };
}

export function updateUserProfile(uid: string, data: Partial<UserProfile>) {
  return setDoc(doc(db, 'users', uid), data, { merge: true });
}

export function subscribeCategories(uid: string, callback: (cats: Category[]) => void): Unsubscribe {
  const q = query(collection(db, 'users', uid, 'categories'), orderBy('name'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) })));
  });
}

export function createCategory(uid: string, name: string, color: string) {
  return addDoc(collection(db, 'users', uid, 'categories'), { name: name.trim(), color });
}

export function removeCategory(uid: string, categoryId: string) {
  return deleteDoc(doc(db, 'users', uid, 'categories', categoryId));
}

export function subscribeItems(uid: string, callback: (items: VelaItem[]) => void): Unsubscribe {
  const q = query(collection(db, 'users', uid, 'items'), orderBy('startDate'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VelaItem, 'id'>) })));
  });
}

export function saveItem(uid: string, itemId: string | null, data: Partial<Omit<VelaItem, 'id'>>) {
  if (itemId) return updateDoc(doc(db, 'users', uid, 'items', itemId), data);
  return addDoc(collection(db, 'users', uid, 'items'), data);
}

export function removeItem(uid: string, itemId: string) {
  return deleteDoc(doc(db, 'users', uid, 'items', itemId));
}

export function subscribeHabits(uid: string, callback: (habits: Habit[]) => void): Unsubscribe {
  const q = query(collection(db, 'users', uid, 'habits'), orderBy('createdAt'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Habit, 'id'>) })));
  });
}

export function saveHabit(uid: string, habitId: string | null, data: Partial<Omit<Habit, 'id'>>) {
  if (habitId) return updateDoc(doc(db, 'users', uid, 'habits', habitId), data);
  return addDoc(collection(db, 'users', uid, 'habits'), data);
}

export function removeHabit(uid: string, habitId: string) {
  return deleteDoc(doc(db, 'users', uid, 'habits', habitId));
}

export function subscribeTimetable(uid: string, callback: (slots: TimetableSlot[]) => void): Unsubscribe {
  const q = query(collection(db, 'users', uid, 'timetable'), orderBy('startTime'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TimetableSlot, 'id'>) })));
  });
}

export function saveTimetableSlot(uid: string, slotId: string | null, data: Partial<Omit<TimetableSlot, 'id'>>) {
  if (slotId) return updateDoc(doc(db, 'users', uid, 'timetable', slotId), data);
  return addDoc(collection(db, 'users', uid, 'timetable'), data);
}

export function removeTimetableSlot(uid: string, slotId: string) {
  return deleteDoc(doc(db, 'users', uid, 'timetable', slotId));
}

export function subscribeSubjects(uid: string, callback: (subjects: Subject[]) => void): Unsubscribe {
  const q = query(collection(db, 'users', uid, 'subjects'), orderBy('name'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Subject, 'id'>) })));
  });
}

export function saveSubject(uid: string, subjectId: string | null, data: Partial<Omit<Subject, 'id'>>) {
  if (subjectId) return updateDoc(doc(db, 'users', uid, 'subjects', subjectId), data);
  return addDoc(collection(db, 'users', uid, 'subjects'), data);
}

export function removeSubject(uid: string, subjectId: string) {
  return deleteDoc(doc(db, 'users', uid, 'subjects', subjectId));
}

export function subscribeTodoLists(uid: string, callback: (lists: TodoList[]) => void): Unsubscribe {
  const q = query(collection(db, 'users', uid, 'todoLists'), orderBy('createdAt'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TodoList, 'id'>) })));
  });
}

export function saveTodoList(uid: string, listId: string | null, data: Partial<Omit<TodoList, 'id'>>) {
  if (listId) return updateDoc(doc(db, 'users', uid, 'todoLists', listId), data);
  return addDoc(collection(db, 'users', uid, 'todoLists'), data);
}

export function removeTodoList(uid: string, listId: string) {
  return deleteDoc(doc(db, 'users', uid, 'todoLists', listId));
}

export function subscribeTodoItems(uid: string, callback: (items: TodoItem[]) => void): Unsubscribe {
  const q = query(collection(db, 'users', uid, 'todoItems'), orderBy('createdAt'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TodoItem, 'id'>) })));
  });
}

export function saveTodoItem(uid: string, itemId: string | null, data: Partial<Omit<TodoItem, 'id'>>) {
  if (itemId) return updateDoc(doc(db, 'users', uid, 'todoItems', itemId), data);
  return addDoc(collection(db, 'users', uid, 'todoItems'), data);
}

export function removeTodoItem(uid: string, itemId: string) {
  return deleteDoc(doc(db, 'users', uid, 'todoItems', itemId));
}

export function subscribeStudyLogs(uid: string, callback: (logs: StudyLog[]) => void): Unsubscribe {
  const q = query(collection(db, 'users', uid, 'studyLogs'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyLog, 'id'>) })));
  });
}

export function addStudyLog(uid: string, data: Omit<StudyLog, 'id'>) {
  return addDoc(collection(db, 'users', uid, 'studyLogs'), data);
}

export function removeStudyLog(uid: string, logId: string) {
  return deleteDoc(doc(db, 'users', uid, 'studyLogs', logId));
}

export function syncPublicWidget(token: string, payload: PublicTimetableWidgetPayload) {
  return setDoc(doc(db, 'publicWidgets', token), payload);
}

export function deletePublicWidget(token: string) {
  return deleteDoc(doc(db, 'publicWidgets', token));
}
