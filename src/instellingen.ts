/** De webinstellingen van Firebase. Die zijn niet geheim: de familiecode beschermt de gegevens, zie firestore.rules. */
export const FIREBASE = {
  apiKey: 'AIzaSyDjAUlOR5Qt5VVuPcA5PhM4DaoKeJVojXo',
  authDomain: 'caravan-ameland.firebaseapp.com',
  projectId: 'caravan-ameland',
  messagingSenderId: '585627100700',
  appId: '1:585627100700:web:8a03f59e5b88144fe261d9',
}
/** De proefversie als een los bestand (npm run deelversie). Daarin mag de app geen bestand laten downloaden. */
export const LOS_BESTAND = import.meta.env.MODE === 'deel'
/** De proefversie (npm run proef): alles blijft in de browser zelf. */
export const PROEF = LOS_BESTAND || import.meta.env.MODE === 'proef'
/** Alleen voor het testen: een nagebootste opslag op deze computer. */
export const EMULATOR = import.meta.env.MODE === 'emulator'
