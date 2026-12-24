// Ilova: router holatiga qarab kirish oynasi yoki qobiq (menyu + sahifa)
import { Shell } from './layout/Shell';
import { LoginView } from './login/LoginView';
import { useRouter } from './router/useRouter';

export function App() {
  const { mode, build, activePath, view, route, rebuild } = useRouter();
  if (mode === 'login') return <LoginView onLoggedIn={route} />;
  if (mode === 'shell') return <Shell key={build} viewRef={view} activePath={activePath} rebuild={rebuild} />;
  return null;
}
