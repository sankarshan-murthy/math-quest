import React from 'react';
import ReactDOM from 'react-dom/client';
import 'katex/dist/katex.min.css';
import './styles.css';
import { App } from './App';
import { startSync, isNativeApp } from './sync';

startSync();

// offline support for the website / Home Screen app (the iOS app ships its files)
if ('serviceWorker' in navigator && location.protocol === 'https:' && !isNativeApp()) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
