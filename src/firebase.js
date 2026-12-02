import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache } from 'firebase/firestore'

// Configuração pública do app web (não é segredo: o acesso aos dados é
// controlado pelas regras em firestore.rules).
const firebaseConfig = {
  apiKey: 'AIzaSyApv3k_EE0s6byHPzJfIijQCgxtwPq0rAo',
  authDomain: 'app-ta-junto.firebaseapp.com',
  projectId: 'app-ta-junto',
  storageBucket: 'app-ta-junto.firebasestorage.app',
  messagingSenderId: '123761800957',
  appId: '1:123761800957:web:bc91c42a73dd102df13094'
}

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
auth.languageCode = 'pt'

let cache
try { cache = persistentLocalCache() } catch { cache = undefined }
export const db = initializeFirestore(app, cache ? { localCache: cache } : {})
