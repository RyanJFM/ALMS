// helps identify problems during development
import { StrictMode } from 'react'
// creates a root connected to a HTML element
import { createRoot } from 'react-dom/client'
// imports main application component
import App from './App.jsx'
// imports authentication provider.
import { AuthProvider } from './context/AuthContext'
// loads global CSS
import './styles/global.css'
import './styles/redesign.css'

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <AuthProvider>
            <App />
        </AuthProvider>
    </StrictMode>,
)
