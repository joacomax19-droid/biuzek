import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut as firebaseSignOut, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      if (currentUser && currentUser.email && currentUser.emailVerified) {
        const profilePath = `users/${currentUser.uid}/private/profile`;
        try {
          const ref = doc(db, 'users', currentUser.uid, 'private', 'profile');
          const snap = await getDoc(ref);
          const displayName = (currentUser.displayName || currentUser.email.split('@')[0] || 'Usuario').slice(0, 100);
          const email = currentUser.email.slice(0, 200);
          const photoURL = (currentUser.photoURL || '').slice(0, 500);

          if (!snap.exists()) {
            await setDoc(ref, {
              ownerId: currentUser.uid,
              displayName,
              email,
              ...(photoURL ? { photoURL } : {}),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(ref, {
              displayName,
              email,
              ...(photoURL ? { photoURL } : {}),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          // Surface structured context if rules fail
          console.warn('Profile sync notice:', err);
          if (err instanceof Error && err.message.includes('permission')) {
            handleFirestoreError(err, OperationType.WRITE, profilePath);
          }
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  return { user, authReady, signOut };
}
