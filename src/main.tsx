import './styles/tokens.css'
import './styles/base.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app-shell/App'
import { createEngineClient } from './engine-client'
import { browserTokenStore } from './features/session-access'
import { bundledPictures } from './pictures'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App
      client={createEngineClient(__ENGINE_URL__)}
      store={browserTokenStore(localStorage)}
      pictures={bundledPictures}
      now={() => new Date()}
    />
  </StrictMode>,
)
