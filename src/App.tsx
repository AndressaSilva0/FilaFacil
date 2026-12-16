import React, { useState, useEffect } from 'react';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import AppLayout, { type InternalScreen } from './components/AppLayout';
import DashboardPage from './pages/DashboardPage';
import AddToQueuePage from './pages/AddToQueuePage';
import QueueListPage from './pages/QueueListPage';
import TVPanelPage from './pages/TVPanelPage';
import StatisticsPage from './pages/StatisticsPage';
import HistoryPage from './pages/HistoryPage';
import ProfilePage, { type UserProfile } from './pages/ProfilePage';
import AdminManagementPage from './pages/AdminManagementPage';
import { authService } from './services/authService';
import { normalizeUnitName } from './utils/units';
import { useToast } from './context/ToastContext';

export type AppScreen =
  | 'landing'
  | 'login'
  | 'register'
  | 'forgot-password'
  | InternalScreen;

const INTERNAL_SCREENS: InternalScreen[] = [
  'dashboard',
  'add-queue',
  'queue-list',
  'statistics',
  'history',
  'profile',
  'admin-ubs',
];

const VALID_SCREENS: AppScreen[] = [
  'landing',
  'login',
  'register',
  'forgot-password',
  'tv-panel',
  ...INTERNAL_SCREENS,
];

export const App: React.FC = () => {
  const { toast } = useToast();

  // Obtém dados do usuário autenticado no momento (nunca mock hardcoded)
  const getUserProfileFromAuth = (): UserProfile | null => {
    const saved = authService.getCurrentUser();
    if (saved) {
      const cleanAvatar = saved.avatarUrl && !saved.avatarUrl.includes('avatar-male-agent.jpg')
        ? saved.avatarUrl
        : '';

      return {
        name: saved.name,
        role: saved.role,
        unit: normalizeUnitName(saved.unit),
        email: saved.email,
        cpf: saved.cpf,
        phone: saved.phone || '',
        registrationNumber: saved.registrationNumber || '',
        avatarUrl: cleanAvatar,
      };
    }
    return null;
  };

  // Inicializa com base no hash da URL se existir (com proteção de rota para telas internas)
  const getScreenFromHash = (): AppScreen => {
    const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
    
    // Suporte a sinônimos de navegação rápida e Smart TV (exige autenticação para proteger dados dos pacientes)
    if (raw === 'tv' || raw === 'tv-panel' || raw === 'painel' || raw === 'painel-tv') {
      return authService.isAuthenticated() ? 'tv-panel' : 'login';
    }
    if (raw === 'queue' || raw === 'fila') {
      return authService.isAuthenticated() ? 'queue-list' : 'login';
    }
    if (raw === 'add' || raw === 'nova-senha' || raw === 'add-queue') {
      return authService.isAuthenticated() ? 'add-queue' : 'login';
    }
    if (raw === 'dash' || raw === 'dashboard') {
      return authService.isAuthenticated() ? 'dashboard' : 'login';
    }

    if (VALID_SCREENS.includes(raw as AppScreen)) {
      // Bloqueio de segurança: rotas internas e painel de TV exigem usuário autenticado
      if ((INTERNAL_SCREENS.includes(raw as InternalScreen) || raw === 'tv-panel') && !authService.isAuthenticated()) {
        return 'login';
      }
      // Bloqueio estrito: área administrativa visível e acessível apenas para ADMIN
      if (raw === 'admin-ubs') {
        const savedUser = authService.getCurrentUser();
        if (savedUser?.role?.toUpperCase() !== 'ADMIN') {
          return 'dashboard';
        }
      }
      return raw as AppScreen;
    }
    return 'landing';
  };

  const [currentScreen, setCurrentScreen] = useState<AppScreen>(getScreenFromHash);

  // Perfil global do usuário operador (sempre sincronizado com a conta logada)
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    return getUserProfileFromAuth() || {
      name: 'Operador UBS',
      role: 'Atendente',
      unit: 'UBS Central',
      email: '',
      cpf: '',
      phone: '',
      registrationNumber: '',
      avatarUrl: '',
    };
  });

  // Ao iniciar ou recarregar, sincroniza com os dados reais do perfil no banco
  useEffect(() => {
    if (authService.isAuthenticated()) {
      authService.getProfile()
        .then((p) => {
          if (p && p.name) {
            const cleanAvatar = p.avatarUrl && !p.avatarUrl.includes('avatar-male-agent.jpg')
              ? p.avatarUrl
              : '';
            setUserProfile({
              name: p.name,
              role: p.role,
              unit: normalizeUnitName(p.unit),
              email: p.email,
              cpf: p.cpf,
              phone: p.phone || '',
              registrationNumber: p.registrationNumber || '',
              avatarUrl: cleanAvatar,
            });
            if (p.role?.toUpperCase() !== 'ADMIN' && window.location.hash.includes('admin-ubs')) {
              setCurrentScreen('dashboard');
              window.history.replaceState(null, '', '#/dashboard');
            }
          }
        })
        .catch((err: any) => {
          if (err?.status === 401) {
            authService.logout();
            setCurrentScreen('login');
            window.history.replaceState(null, '', '#/login');
          }
        });
    }
  }, []);

  // Sincroniza o hash da URL quando a tela mudar, aplicando Auth Guard estrito
  const navigateTo = (screen: AppScreen) => {
    // Verificação de segurança: telas internas e Painel de TV exigem login ativo
    if ((INTERNAL_SCREENS.includes(screen as InternalScreen) || screen === 'tv-panel') && !authService.isAuthenticated()) {
      setCurrentScreen('login');
      window.history.pushState(null, '', '#/login');
      return;
    }

    // Bloqueio estrito para tela administrativa (apenas ADMIN)
    if (screen === 'admin-ubs') {
      const activeUser = getUserProfileFromAuth();
      if ((activeUser?.role || userProfile.role)?.toUpperCase() !== 'ADMIN') {
        setCurrentScreen('dashboard');
        window.history.pushState(null, '', '#/dashboard');
        return;
      }
    }

    // Ao navegar para tela interna, sempre recarrega os dados da conta ativa
    if (INTERNAL_SCREENS.includes(screen as InternalScreen)) {
      const activeUser = getUserProfileFromAuth();
      if (activeUser) {
        setUserProfile(activeUser);
      }
    }

    setCurrentScreen(screen);
    const hash = screen === 'landing' ? '' : `#/${screen}`;
    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash || window.location.pathname);
    }
  };

  // Escuta alterações de navegação (botão Voltar/Avançar do navegador ou digitação no link)
  useEffect(() => {
    const handleHashChange = () => {
      const nextScreen = getScreenFromHash();
      if (INTERNAL_SCREENS.includes(nextScreen as InternalScreen)) {
        const activeUser = getUserProfileFromAuth();
        if (activeUser) {
          setUserProfile(activeUser);
        }
      }
      setCurrentScreen(nextScreen);
    };

    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);

    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, []);

  const handleLogout = () => {
    authService.logout();
    setUserProfile({
      name: 'Operador UBS',
      role: 'Atendente',
      unit: 'UBS Central',
      email: '',
      cpf: '',
      phone: '',
      registrationNumber: '',
      avatarUrl: '',
    });
    navigateTo('landing');
  };

  return (
    <>
      {/* Telas Públicas / Autenticação */}
      {currentScreen === 'landing' && (
        <LandingPage
          onOpenSystem={() => navigateTo(authService.isAuthenticated() ? 'dashboard' : 'login')}
          onOpenTvPanel={() => {
            if (!authService.isAuthenticated()) {
              toast.warning('Faça login na sua conta UBS para acessar o Painel de TV ao vivo.');
              navigateTo('login');
              return;
            }
            navigateTo('tv-panel');
          }}
        />
      )}

      {currentScreen === 'login' && (
        <LoginPage
          onNavigateToRegister={() => navigateTo('register')}
          onNavigateToForgot={() => navigateTo('forgot-password')}
          onBackToHome={() => navigateTo('landing')}
          onLoginSuccess={() => {
            const saved = authService.getCurrentUser();
            if (saved) {
              const cleanAvatar = saved.avatarUrl && !saved.avatarUrl.includes('avatar-male-agent.jpg')
                ? saved.avatarUrl
                : '';
              setUserProfile({
                name: saved.name,
                role: saved.role,
                unit: normalizeUnitName(saved.unit),
                email: saved.email,
                cpf: saved.cpf,
                phone: saved.phone || '',
                registrationNumber: saved.registrationNumber || '',
                avatarUrl: cleanAvatar,
              });
            }
            navigateTo('dashboard');
          }}
        />
      )}

      {currentScreen === 'register' && (
        <RegisterPage
          onNavigateToLogin={() => navigateTo('login')}
          onRegisterSuccess={() => navigateTo('login')}
        />
      )}

      {currentScreen === 'forgot-password' && (
        <ForgotPasswordPage
          onNavigateToLogin={() => navigateTo('login')}
        />
      )}

      {/* Painel de TV (Fullscreen / Dark, protegido por autenticação) */}
      {currentScreen === 'tv-panel' && authService.isAuthenticated() && (
        <TVPanelPage onNavigate={(screen) => navigateTo(screen)} />
      )}

      {/* Telas Internas com AppLayout (Sidebar + Top Header) */}
      {(currentScreen === 'dashboard' ||
        currentScreen === 'add-queue' ||
        currentScreen === 'queue-list' ||
        currentScreen === 'statistics' ||
        currentScreen === 'history' ||
        currentScreen === 'profile' ||
        currentScreen === 'admin-ubs') && (
        <AppLayout
          currentScreen={currentScreen}
          onNavigate={(screen) => navigateTo(screen)}
          onLogout={handleLogout}
          userProfile={userProfile}
        >
          {currentScreen === 'dashboard' && (
            <DashboardPage onNavigate={(screen) => navigateTo(screen)} />
          )}
          {currentScreen === 'add-queue' && (
            <AddToQueuePage onNavigate={(screen) => navigateTo(screen)} />
          )}
          {currentScreen === 'queue-list' && (
            <QueueListPage onNavigate={(screen) => navigateTo(screen)} />
          )}
          {currentScreen === 'statistics' && (
            <StatisticsPage onNavigate={(screen) => navigateTo(screen)} />
          )}
          {currentScreen === 'history' && (
            <HistoryPage onNavigate={(screen) => navigateTo(screen)} />
          )}
          {currentScreen === 'profile' && (
            <ProfilePage
              userProfile={userProfile}
              onUpdateProfile={setUserProfile}
              onNavigate={(screen) => navigateTo(screen)}
            />
          )}
          {currentScreen === 'admin-ubs' && (
            <AdminManagementPage
              userProfile={userProfile}
              onNavigate={(screen) => navigateTo(screen)}
            />
          )}
        </AppLayout>
      )}
    </>
  );
};

export default App;
