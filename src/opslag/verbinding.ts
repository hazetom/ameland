import { initializeApp } from 'firebase/app'
import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { EMULATOR, FIREBASE } from '../instellingen'
import { wolkOpslag } from './wolk'

// Bewaart wat is opgehaald op de telefoon, zodat je het ook zonder internet ziet.
const db = initializeFirestore(initializeApp(EMULATOR ? { ...FIREBASE, projectId: 'demo-ameland' } : FIREBASE), {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})
if (EMULATOR) connectFirestoreEmulator(db, '127.0.0.1', 8085)

export const verbind = (code: string, stand: Parameters<typeof wolkOpslag>[2]) => wolkOpslag(db, code, stand)
