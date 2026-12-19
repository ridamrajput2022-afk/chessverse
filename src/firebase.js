
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAFlGbvECq6arzXo3MUitb9KXtaYgGcAlA",
  authDomain: "check-versee.firebaseapp.com",
  projectId: "check-versee",
  storageBucket: "check-versee.firebasestorage.app",
  messagingSenderId: "922113591668",
  appId: "1:922113591668:web:4d298a14be5e21da934421",
  measurementId: "G-RP6RLPYEM5"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export async function authenticateUser() {
  if (!auth.currentUser) {
    await signInAnonymously(auth);
  }

  return auth.currentUser;
}
