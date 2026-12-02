import { initializeApp } from 'firebase/app'
import { getAuth, connectAuthEmulator } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, connectFirestoreEmulator } from 'firebase/firestore'

// Modo de teste local: `npm run dev:emulador` liga o app no emulador do Firebase
// (contas e dados só existem no seu computador; nada vai para o projeto real).
const EMULATOR = import.meta.env.VITE_EMULATOR === '1'

// Configuração pública do app web (não é segredo: o acesso aos dados é
// controlado pelas regras em firestore.rules).
const firebaseConfig = EMULATOR
  ? { apiKey: 'demo-key', authDomain: 'localhost', projectId: 'demo-ta-junto', appId: 'demo' }
  : {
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
try { cache = EMULATOR ? undefined : persistentLocalCache() } catch { cache = undefined }
export const db = initializeFirestore(app, cache ? { localCache: cache } : {})

if (EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
