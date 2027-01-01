import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import { AuthProvider } from './lib/auth';
import { wakeServer } from './lib/api';
import './index.css';

wakeServer();
localStorage.removeItem('userBookings'); // copies kept by the old version; the server has the real list

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
