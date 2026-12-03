import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { StoreProvider } from './store'
import { AuthProvider } from './auth'
import App from './App'
import './styles.css'
import { setupUpdates } from './updates'

setupUpdates()

// Fora do computador de desenvolvimento, deixa espaço para o selo do Netlify
if (!/^(localhost|127.0.0.1)$/.test(location.hostname) || new URLSearchParams(location.search).has('selo')) {
  document.documentElement.classList.add('has-host-badge')
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <StoreProvider>
          <App />
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
