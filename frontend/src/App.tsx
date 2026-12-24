// Ilova: router holatiga qarab kirish oynasi yoki qobiq (menyu + sahifa)
import { Shell } from './components/layout/MainLayout';
import { LoginView } from './pages/Auth/Login/LoginView';
import { useRouter } from './routes/useRouter';

export function App() {
  const { mode, build, activePath, view, route, rebuild } = useRouter();
  if (mode === 'login') return <LoginView onLoggedIn={route} />;
  if (mode === 'shell') return <Shell key={build} viewRef={view} activePath={activePath} rebuild={rebuild} />;
  return null;
}
