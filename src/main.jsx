import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/manrope/wght.css'
import '@fontsource-variable/inter/wght.css'
import './styles/math.css'
import './styles/site.css'
import App from './App.jsx'
import { StoreProvider, loadInitial } from './lib/store.jsx'

const initial = await loadInitial()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <StoreProvider initial={initial}><App /></StoreProvider>
    </BrowserRouter>
  </StrictMode>,
)
