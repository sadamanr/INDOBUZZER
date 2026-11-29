import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ThemeProvider, useTheme } from './lib/theme.tsx';
import './index.css';

function ThemedRoot() {
  const { theme } = useTheme();
  return (
    <>
      <Toaster position="top-right" richColors closeButton theme={theme} />
      <App />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <ThemeProvider>
      <ThemedRoot />
    </ThemeProvider>
  </ErrorBoundary>
);
