import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDgVxQ9w2eDD7FI5hbML4DK7jTXftATslQ',
  authDomain: 'beika-20nxskypqz.firebaseapp.com',
  projectId: 'beika-20nxskypqz',
  storageBucket: 'beika-20nxskypqz.firebasestorage.app',
  messagingSenderId: '902802179644',
  appId: '1:902802179644:web:1e6ebef7f37fc0a1c12539',
  measurementId: 'G-4NX7YKQ8W5',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
