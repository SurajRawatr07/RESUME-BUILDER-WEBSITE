import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

const rootEl = document.getElementById('root');

if (!rootEl) {
  console.error('[ResumeCraft] Root container #root not found in DOM.');
} else {
  try {
    createRoot(rootEl).render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  } catch (err) {
    console.error('[ResumeCraft] Fatal application boot error:', err);
    rootEl.innerHTML =
      '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;font-family:\'Times New Roman\',Times,serif;text-align:center;"><div><h1 style="font-size:22px;margin-bottom:8px;">Resume Craft</h1><p style="color:#475569;margin-bottom:16px;">Something went wrong while loading the application. Please refresh the page.</p><button onclick="window.location.reload()" style="padding:10px 18px;border-radius:8px;border:none;background:#4f46e5;color:#fff;cursor:pointer;font-weight:600;">Reload Page</button></div></div>';
  }
}
