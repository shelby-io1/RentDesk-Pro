import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { setupPythonBridge } from './services/pythonBridge';
import { ClientErrorBoundary } from './components/ErrorBoundary';
import { showAppAlert } from './components/ThemedAlert';

// Setup Python bridge adapter for FastAPI backend
setupPythonBridge();

// Surface unexpected runtime errors instead of crashing silently.
window.addEventListener('error', (e) => {
  const msg = e.error?.message || e.message || 'Unknown runtime error';
  showAppAlert({ type: 'error', title: 'Runtime Error', message: msg });
});
window.addEventListener('unhandledrejection', (e) => {
  const reason = e.reason;
  const msg = reason?.message || String(reason) || 'An unexpected error occurred';
  showAppAlert({ type: 'error', title: 'Unexpected Error', message: msg });
});

const bootApp = () => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ClientErrorBoundary>
        <App />
      </ClientErrorBoundary>
    </StrictMode>,
  );
};

const isDesktop = new URLSearchParams(window.location.search).get('desktop') === 'true';

if (isDesktop) {
  document.documentElement.classList.add('desktop');
}

if (isDesktop && !window.javaBridge) {
  const checkBridge = setInterval(() => {
    if (window.javaBridge) {
      clearInterval(checkBridge);
      bootApp();
    }
  }, 10);
} else {
  bootApp();
}

