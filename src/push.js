// Avisos no celular (push) com Firebase Cloud Messaging.
// O app guarda o código do aparelho em pushTokens/{código}; a função do Netlify
// (netlify/functions/notify.mjs) é quem decide quem recebe cada aviso e envia.
import { getMessaging, getToken, deleteToken, isSupported } from 'firebase/messaging'
import { doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore'
import { app, auth, db } from './firebase'

// Chave pública "Web Push" do Firebase (Configurações do projeto → Cloud Messaging → Certificados push da Web).
// Não é segredo. Enquanto estiver vazia, o botão de ativar avisos não aparece.
export const VAPID_KEY = 'BEYa3LJewEJDVLaf4jBk97QPKrB_QDKhf1LXoHtLbhDiaLjUqrxEqUs3okT4K3KfYfUQJC0jLja-5GTQxITZwTI'

const EMULATOR = import.meta.env.VITE_EMULATOR === '1'
const LS = 'tajunto:push'

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
export const isInstalled = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

export async function pushStatus() {
  if (!VAPID_KEY || EMULATOR) return 'indisponivel'
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return isIOS() && !isInstalled() ? 'instalar' : 'indisponivel'
  if (!(await isSupported().catch(() => false))) return isIOS() && !isInstalled() ? 'instalar' : 'indisponivel'
  if (Notification.permission === 'denied') return 'bloqueado'
  if (Notification.permission === 'granted' && localStorage.getItem(LS)) return 'ativo'
  return 'desligado'
}

export async function enablePush() {
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw Object.assign(new Error('permissão negada'), { code: 'push/denied' })
  const reg = await navigator.serviceWorker.ready
  const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg })
  await setDoc(doc(db, 'pushTokens', token), { uid: auth.currentUser.uid, ua: navigator.userAgent.slice(0, 200), updatedAt: serverTimestamp() })
  localStorage.setItem(LS, token)
  return token
}

export async function disablePush() {
  const token = localStorage.getItem(LS)
  localStorage.removeItem(LS)
  if (token) await deleteDoc(doc(db, 'pushTokens', token)).catch(() => {})
  await deleteToken(getMessaging(app)).catch(() => {})
}

// Pede ao servidor para avisar a outra pessoa. Não trava o app se falhar.
export async function notify(type, payload) {
  if (EMULATOR || !VAPID_KEY) return
  try {
    const idToken = await auth.currentUser?.getIdToken()
    if (!idToken) return
    await fetch('/.netlify/functions/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ type, ...payload }),
      keepalive: true
    })
  } catch { /* sem aviso desta vez */ }
}
