import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Self-hosted fonts (bundled by Vite, so the site's CSP of font-src 'self' allows them). Inter for Latin text,
// Noto Sans Devanagari for Hindi and Marathi; each downloads only the scripts a page actually uses.
import '@fontsource-variable/inter';
import '@fontsource-variable/noto-sans-devanagari';
import { App } from './App';
import { initAuth } from './auth';
// Local mode is known only after /config.json is read, so start rendering after that.
void initAuth().then(() => createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>));
