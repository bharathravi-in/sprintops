import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { useRealtime } from './hooks/useRealtime.js';
import { AppRoutes } from './routes/AppRoutes.js';
import { AuthProvider, useAuth } from './store/AuthContext.js';
import { ColorModeProvider } from './theme/ColorModeContext.js';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

/** Opens the realtime channel once a session exists. */
function RealtimeGate() {
  const { user } = useAuth();
  useRealtime(!!user);
  return null;
}

export function App() {
  return (
    <ColorModeProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <RealtimeGate />
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ColorModeProvider>
  );
}
