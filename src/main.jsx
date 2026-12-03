import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { StoreProvider } from './store'
import { AuthProvider } from './auth'
import App from './App'
import './styles.css'
import { setupUpdates } from './updates'

setupUpdates()

// No endereço antigo (Netlify), deixa espaço para o selo "Powered by Netlify"
if (location.hostname.endsWith('netlify.app') || new URLSearchParams(location.search).has('selo')) {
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
