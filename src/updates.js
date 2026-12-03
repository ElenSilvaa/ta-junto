// Atualização automática do app instalado.
// O service worker novo assume na hora (skipWaiting); aqui a página percebe e recarrega
// para usar o código novo. Se a pessoa estiver digitando, mostra um botão em vez de recarregar.
import { registerSW } from 'virtual:pwa-register'

const typing = () => {
  const el = document.activeElement
  return !!el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') && !!el.value
}

function banner(withButton) {
  if (document.querySelector('.update-toast')) return
  const d = document.createElement('div')
  d.className = 'update-toast'
  d.setAttribute('role', 'status')
  if (withButton) {
    d.innerHTML = '<span>Tem versão nova do app.</span>'
    const b = document.createElement('button')
    b.textContent = 'Atualizar'
    b.onclick = () => location.reload()
    d.appendChild(b)
  } else {
    d.textContent = 'Atualizando para a versão nova…'
  }
  document.body.appendChild(d)
}

export function setupUpdates() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return
  const hadController = !!navigator.serviceWorker.controller
  let done = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || done) return // primeira instalação: nada a recarregar
    done = true
    if (typing()) return banner(true)
    banner(false)
    setTimeout(() => location.reload(), 700)
  })

  registerSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      if (!reg) return
      const check = () => reg.update().catch(() => {})
      setInterval(check, 30 * 60 * 1000) // a cada 30 min
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
    }
  })
}
