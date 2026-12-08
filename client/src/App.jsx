import { Suspense, useEffect, useRef, useState } from 'react';
import { lazyWithRetry as lazy } from './utils/lazyWithRetry';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import { VoiceProvider } from './context/VoiceContext.jsx';
import { ContextMenuProvider } from './context/ContextMenuContext.jsx';
import { useStore } from './store/useStore';
import { getPlatformStatus } from './api/endpoints';
import { startBoot, cachedBoot, onBootSection, bootstrapActive } from './utils/bootstrap';
import MaintenanceScreen from './pages/MaintenanceScreen.jsx';
import { playSound } from './utils/sounds';
import LoadingScreen from './components/LoadingScreen.jsx';
import TitleBar from './components/TitleBar.jsx';
import { CUSTOM_BACKGROUND_ENABLED } from './utils/featureFlags';
import { useApplyAppearance } from './components/AppearanceRuntime.jsx';
import { useApplyExtraPrefs } from './components/ExtraPrefsRuntime.jsx';
import { migrateZoomValue } from './utils/zoomDefault';

// O app logado também vira pacote próprio: quem abre o site, o login ou o
// cadastro não baixa o app inteiro. Quem está logado não espera mais por
// isso: o download começa junto com a tela de carregamento (ProtectedRoute).
const loadMainApp = () => import('./pages/MainApp.jsx');
const MainApp = lazy(loadMainApp);
import { useLiveRefresh, sameData } from './utils/liveRefresh';

// Telas que quem já está logado quase nunca vê (login, cadastro, página
// de divulgação, editor de interface) viram pacotes separados: quem abre
// o app logado não baixa esse código, e quem está no login não baixa o
// app inteiro antes de precisar.
const CallActivitiesEmbed = lazy(() => import('./pages/embed/CallActivitiesEmbed.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage.jsx'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.jsx'));
const OAuthReturnPage = lazy(() => import('./pages/OAuthReturnPage.jsx'));
// "Entrar com o celular" (Fase 5): tela do celular que aprova o QR do PC.
const QrApprovePage = lazy(() => import('./pages/QrApprovePage.jsx'));
const LandingPage = lazy(() => import('./pages/LandingPage.jsx'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage.jsx'));
const BlogPage = lazy(() => import('./pages/BlogPage.jsx'));
const StatusPage = lazy(() => import('./pages/StatusPage.jsx'));
// Página escondida: o site no jeito dos anos 2000 (só pelo endereço /2000).
const Retro2000Page = lazy(() => import('./pages/Retro2000Page.jsx'));
const InterfaceEditorPage = lazy(() => import('./pages/InterfaceEditorPage.jsx'));
const DevStudioPage = lazy(() => import('./pages/DevStudioPage.jsx'));

// "Em reforma" (see adminController.setMaintenanceMode) only gates the
// actual protected app — /login, /register etc stay reachable regardless,
// so a staff member whose session lapsed during maintenance can still log
// back in. Checked once per mount and again every 30s so it takes effect
// for anyone with the app already open, not just on a fresh page load; the
// real enforcement is server-side (middleware/auth.js's requireAuth) —
// this is just the client reflecting that state instead of every request
// failing with an unexplained 503.
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  useEffect(() => { loadMainApp().catch(() => {}); }, []);
  const [maintenance, setMaintenance] = useState(null);
  const [staffBypassed, setStaffBypassed] = useState(false);
  // BUG CORRIGIDO ("a tela de carregamento não aparece mais / quero ela
  // aparecendo e sumindo quando tudo tiver carregado de verdade"): a
  // correção anterior deixou esse tempo mínimo tão curto (150ms) que na
  // prática a tela nunca chegava a ficar visível de verdade — ela
  // desaparecia quase junto com a checagem de login, bem antes dos
  // dados reais (comunidade, avatares) sequer começarem a chegar. O
  // problema não era o tempo mínimo em si — era a tela nunca ter sido
  // amarrada ao carregamento de dados REAIS, só a um relógio arbitrário.
  // Agora ela só some quando a comunidade (membros, com as fotos de
  // perfil) já tiver terminado de carregar de verdade — ver
  // communityPreview abaixo — não mais um tempo fixo qualquer.
  const MIN_SPLASH_MS = 150;
  const [minSplashDone, setMinSplashDone] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setMinSplashDone(true), MIN_SPLASH_MS);
    return () => clearTimeout(id);
  }, []);

  // Item pedido: "sistema podendo mudar o zoom... pra melhor
  // personalização" — aplica o valor já salvo (localStorage, lido na
  // inicialização do store) assim que o app monta, antes até da
  // sessão/conta terminar de carregar — sem isso, a variável CSS só
  // ganharia um valor depois que a pessoa mexesse no controle pela
  // primeira vez nesse dispositivo.
  useEffect(() => {
    document.documentElement.style.setProperty('--chat-zoom', useStore.getState().chatZoom);
    // Item pedido: "adicione nas configurações do usuário ele poder
    // aumentar ou diminuir o zoom quanto quiser" — mesmo raciocínio do
    // chat-zoom acima (aplica o valor local assim que o app monta, sem
    // esperar a conta carregar), mas passando pela ACTION do store (não
    // só setProperty direto) — é ela que decide entre zoom nativo
    // (Electron) ou CSS (navegador/Android), ver setInterfaceZoom em
    // useStore.js.
    // Aplica já migrando um 1.2 "de padrão antigo" pra 1.0 na pintura
    // inicial (sem marcar o flag ainda — a conta, em AuthContext, é a
    // fonte de verdade e finaliza a migração). Ver utils/zoomDefault.js.
    useStore.getState().setInterfaceZoom(migrateZoomValue(useStore.getState().interfaceZoom));
  }, []);

  // Item pedido: "Movimento reduzido... desativar/reduzir animações,
  // transições, efeitos... Utilizar @media (prefers-reduced-motion:
  // reduce) e também uma preferência própria do Project Club" +
  // "Contraste alto" + "Saturação" + "Tamanho do texto... aplicar
  // através de variáveis CSS" — reage direto ao userSettings do
  // store (não só uma vez na montagem, já que ele só chega depois de
  // uma chamada assíncrona ao servidor — ver MainApp.jsx) e aplica
  // tudo de verdade na interface toda, não só na tela de
  // Configurações onde a pessoa mexeu.
  const userSettings = useStore((s) => s.userSettings);
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('reduced-motion-pref', !!userSettings?.reducedMotion);
    html.classList.toggle('high-contrast-pref', !!userSettings?.highContrast);
    html.style.setProperty('--font-scale', userSettings?.textScale ?? 1);
    html.style.setProperty('--saturation', `${userSettings?.saturation ?? 100}%`);
  }, [userSettings]);

  const applyPlatformStatus = (d) => {
    if (!d) return;
    setMaintenance((prev) => (sameData(prev, d) ? prev : d));
    const nextDisabled = d.disabledSystems || [];
    if (!sameData(useStore.getState().disabledSystems, nextDisabled)) useStore.getState().setDisabledSystems(nextDisabled);
  };
  const checkPlatformStatus = () => getPlatformStatus().then(applyPlatformStatus).catch(() => {});
  // Com conta: o status vem dentro do pacote de abertura (utils/bootstrap.js)
  // e das atualizações globais — sem requisição própria. Sem conta (tela
  // de login), busca sozinho como antes.
  useEffect(() => onBootSection('status', applyPlatformStatus), []);
  useEffect(() => {
    if (!loading && !user) checkPlatformStatus();
  }, [loading, user]);
  // Tempo real: o status (manutenção/sistemas desligados) segue o relógio
  // global, que pausa com a aba escondida. Sistemas desligados já chegam
  // por socket (system:toggles-update), então basta checar a cada 30s
  // (60s com o socket conectado) — antes era a cada 11s, uma consulta ao
  // banco por pessoa online o tempo todo.
  useLiveRefresh(() => checkPlatformStatus(), { interval: 30000, realtimeInterval: 60000, enabled: !user || !bootstrapActive() });

  // A busca da comunidade (usada tanto pra saber "já carregou de
  // verdade" quanto pras fotos de perfil reais na tela de esqueleto —
  // ver AppSkeletonScreen) só pode começar depois que a checagem de
  // login já resolveu E existe uma conta de verdade — antes disso a
  // chamada falharia com 401. `communityPreview` fica `null` enquanto
  // ainda não sabemos, e vira um array (mesmo vazio, se a busca falhar)
  // assim que sabemos — null é o único valor que mantém a tela de
  // esqueleto visível.
  const [communityPreview, setCommunityPreview] = useState(null);
  const communityFetchStarted = useRef(false);
  useEffect(() => {
    if (loading || !user || communityFetchStarted.current) return;
    communityFetchStarted.current = true;
    // Pacote de abertura (uma requisição só, ver utils/bootstrap.js). Se
    // já existe a cópia local da última vez, a tela abre na hora com ela
    // e atualiza quando a resposta chegar.
    const boot = startBoot(user.id);
    const fromCache = cachedBoot()?.community;
    if (fromCache) setCommunityPreview((fromCache.members || []).slice(0, 7));
    boot.then((r) => {
      if (r.data.status) applyPlatformStatus(r.data.status);
      // Se a busca falhar (rede caiu, etc.), não trava a pessoa numa
      // tela de carregamento pra sempre — considera "carregado" mesmo
      // assim (sem fotos de prévia) e deixa ela entrar no app normal,
      // que vai tentar essa mesma busca de novo por conta própria.
      if (r.data.community) setCommunityPreview((r.data.community.members || []).slice(0, 7));
      else if (!fromCache) setCommunityPreview([]);
    }).catch(() => { if (!fromCache) setCommunityPreview([]); });
  }, [loading, user]);

  // Só considera "pronto" (esconde a tela de esqueleto) quando: a
  // checagem de login terminou, o tempo mínimo já passou (evita um
  // "pisca" de meio frame em conexões muito rápidas), e — só quando
  // existe uma conta de verdade — a comunidade também já carregou.
  // Sem conta (vai cair no redirect pro login logo abaixo) não precisa
  // esperar a comunidade, que nunca vai carregar mesmo.
  const appReady = !loading && minSplashDone && (!user || communityPreview !== null);
  if (!appReady) return <AppSkeletonScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.emailVerified) return <Navigate to="/verify-email" replace />;

  const isStaff = ['ADMIN', 'MODERATOR'].includes(user.platformRole);
  if (maintenance?.maintenanceMode && !(isStaff && staffBypassed)) {
    return <MaintenanceScreen message={maintenance.maintenanceMessage} onStaffBypass={() => setStaffBypassed(true)} />;
  }
  // Without this, removing the "pular" button on VerifyEmailPage would be
  // purely cosmetic — a logged-in-but-unverified user could still just type
  // any app URL and land straight in MainApp, since a valid access token is
  // already issued at registration (see authController.register). This is
  // the actual enforcement point: no verified e-mail, no access past here,
  // regardless of what URL is typed.
  return children;
}

// Reaproveitado pelas duas rotas que precisam do app protegido de verdade
// (o catch-all "/*" pra qualquer URL interna, e a raiz "/" quando a
// pessoa já está logada — ver RootGate abaixo) — sem duplicar a árvore
// de providers (Socket/Voice/ContextMenu) em dois lugares diferentes.
function ProtectedApp() {
  return (
    <ProtectedRoute>
      <SocketProvider>
        <VoiceProvider>
          <ContextMenuProvider>
            {/* Mesma tela de carregamento do ProtectedRoute: sem piscar na troca. */}
            <Suspense fallback={<AppSkeletonScreen />}>
              <MainApp />
            </Suspense>
          </ContextMenuProvider>
        </VoiceProvider>
      </SocketProvider>
    </ProtectedRoute>
  );
}

// Item pedido: abrir o site direto não deve mais cair no formulário de
// login sem nenhuma introdução — a raiz "/" agora mostra a página
// inicial pública (LandingPage.jsx, estilo Discord) pra quem ainda não
// está logado, e só entra direto no app de verdade pra quem já tem
// sessão ativa (mesmo comportamento de antes, preservado).
// Item pedido: a página inicial (com os botões de baixar .exe/.apk/
// .AppImage) só faz sentido pra quem está no NAVEGADOR — dentro do
// próprio app instalado (Windows/Linux/Android) não faz sentido nenhum
// mostrar "baixar para Windows" pra quem já está rodando o app do
// Windows. isNativeApp() detecta os dois tipos de app nativo que esse
// projeto tem: Electron (desktop, expõe window.electronAPI via
// preload.js) e Capacitor (Android, expõe window.Capacitor).
function isNativeApp() {
  if (typeof window === 'undefined') return false;
  if (window.electronAPI) return true;
  return !!window.Capacitor?.isNativePlatform?.();
}

// BUG CORRIGIDO ("clicar em Comunidade recarrega a página inteira"): "/"
// e "/*" eram DUAS entradas <Route> separadas, mesmo as duas
// terminando em <ProtectedApp/> — só que pro React Router (e pro React
// por baixo), rotas DIFERENTES na árvore de JSX nunca preservam a
// identidade do componente entre uma e outra, mesmo renderizando "a
// mesma coisa". Navegar de qualquer lugar (ex: /dms) de volta pra "/"
// desmontava o <ProtectedApp>/<MainApp> inteiro e montava um novo do
// zero — reexecutando TODOS os efeitos de inicialização (buscar
// clubes, checar atualização, registrar push, recalcular o badge...) a
// cada clique, o que "parece" um recarregamento completo mesmo sem ser
// de verdade um F5 no navegador. RootGate agora cuida de "/" e "/*" ao
// mesmo tempo, numa ÚNICA <Route>, usando o pathname atual (useLocation)
// só pra decidir se mostra a página de marketing (só na raiz "/", só
// pra quem não está logado) — sem nunca duplicar a rota que leva no
// <ProtectedApp/>, que a partir de agora é sempre a MESMA instância,
// nunca remontada só por causa de navegação interna.
function RootGate() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (user) return <ProtectedApp />;
  if (location.pathname !== '/') return <ProtectedApp />; // ProtectedRoute (dentro) cuida do redirecionamento pro /login
  // App nativo sem sessão ativa vai direto pro login — sem passar pela
  // página de marketing/download no meio do caminho.
  if (isNativeApp()) return <Navigate to="/login" replace />;
  return <LandingPage />;
}

// BUG CORRIGIDO ("fica um tempinho numa tela meio azul escura antes de
// carregar"): tela de carregamento de verdade agora — logo do app,
// texto "Carregando..." e um spinner redondo — em vez do esqueleto
// tipo Discord/Instagram que existia antes (substituído por completo,
// mesmo propósito, visual pedido diferente). Só some quando: a conta
// já foi checada, o tempo mínimo já passou (evita um "pisca" em
// conexões muito rápidas), e a comunidade (canais/membros) já
// carregou — a segunda parte da espera (socket conectado = "online",
// mensagens do canal atual) acontece um passo depois, já dentro do
// MainApp (ver LoadingScreen ali), porque só lá o socket já existe de
// verdade (SocketProvider só é montado depois deste ponto).
function AppSkeletonScreen() {
  // Mantém o "toque" sonoro de abrir o app, que antes vivia na tela de
  // splash antiga — só o visual mudou, o som de abertura continua.
  useEffect(() => { playSound('appOpen'); }, []);

  return <LoadingScreen />;
}

export default function App() {
  // O app Android nativo mostra o site num WebView só e troca de página
  // por aqui (sem recarregar o site inteiro a cada menu).
  const navigate = useNavigate();
  useEffect(() => {
    window.__pcNavigate = (to) => navigate(to);
    return () => { delete window.__pcNavigate; };
  }, [navigate]);
  const theme = useStore((s) => s.theme);
  const customBackground = useStore((s) => s.customBackground);
  // Personalizar layout: atributos/variáveis no <html> (ver utils/appearance.js).
  useApplyAppearance();
  useApplyExtraPrefs();

  // Deterrent-only "no inspecting" measures: blocks the browser's own
  // right-click menu everywhere (custom context menus elsewhere in the app
  // already call preventDefault() themselves — this is just the fallback
  // for everywhere else) and the common inspect-element/view-source
  // shortcuts (F12, Ctrl/Cmd+Shift+I/J/C, Ctrl/Cmd+U). Worth being honest
  // about what this actually is: a deterrent for casual right-click use,
  // not real security — anyone who actually wants dev tools open can still
  // get to them (browser menu, About page, a different shortcut), and
  // nothing server-side depends on this holding. Real protection for
  // anything sensitive has to live on the server, not the client.
  useEffect(() => {
    const onContextMenu = (e) => e.preventDefault();
    const onKeyDown = (e) => {
      const key = e.key?.toLowerCase();
      const blockedCombo = (e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(key);
      const viewSource = (e.ctrlKey || e.metaKey) && key === 'u';
      if (key === 'f12' || blockedCombo || viewSource) e.preventDefault();
    };
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // A custom background is a single gradient painted on one fixed,
  // full-viewport backdrop element (#custom-bg-backdrop, rendered below)
  // sitting behind everything — see the .custom-bg-active rules in
  // global.css for how surface panels turn semi-transparent so that one
  // backdrop shows through them consistently, and why menus/modals
  // deliberately don't. Clearing it removes the backdrop's gradient and the
  // transparency overrides at once; the theme's normal solid colors show
  // again everywhere.
  useEffect(() => {
    const backdrop = document.getElementById('custom-bg-backdrop');
    // Função desativada (CUSTOM_BACKGROUND_ENABLED em utils/featureFlags.js):
    // mesmo que exista um customBackground salvo de antes no store de algum
    // usuário, ele deixa de ser aplicado — sempre cai na cor sólida do tema.
    if (CUSTOM_BACKGROUND_ENABLED && customBackground) {
      if (backdrop) backdrop.style.background = `linear-gradient(to bottom, ${customBackground.top}, ${customBackground.bottom})`;
      document.documentElement.classList.add('custom-bg-active');
    } else {
      if (backdrop) backdrop.style.background = 'none';
      document.documentElement.classList.remove('custom-bg-active');
    }
  }, [customBackground]);

  return (
    <div className="app-root-with-titlebar">
      <TitleBar />
      <div id="custom-bg-backdrop" />
      <div className="app-routes-container">
        <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/oauth/retorno" element={<OAuthReturnPage />} />
          <Route path="/entrar-qr" element={<QrApprovePage />} />
          <Route path="/privacidade" element={<PrivacyPage />} />
          <Route path="/termos" element={<PrivacyPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogPage />} />
          {/* Página inicial (vitrine + downloads) mesmo logado: o "/" de quem tem
              sessão entra direto no app, então ela ganha este endereço próprio. */}
          <Route path="/site" element={<LandingPage />} />
          <Route path="/status" element={<StatusPage />} />
          <Route path="/2000/*" element={<Retro2000Page />} />
          {/* Club Penguin removido (nov/2026): o app Android antigo abria /praca/app. */}
          <Route path="/praca/app" element={<Navigate to="/" replace />} />
          <Route
            path="/admin/interface-editor"
            element={
              <ProtectedRoute>
                <InterfaceEditorPage />
              </ProtectedRoute>
            }
          />
          {/* Project Club Dev: editor do código do Project Club (só admins) */}
          <Route path="/dev" element={<ProtectedRoute><DevStudioPage /></ProtectedRoute>} />
          {/* Atividades da call dentro do app Android (WebView por cima da chamada nativa). */}
          <Route path="/embed/atividades-call/:channelId" element={<ProtectedRoute><SocketProvider><VoiceProvider><Suspense fallback={null}><CallActivitiesEmbed /></Suspense></VoiceProvider></SocketProvider></ProtectedRoute>} />
          <Route path="/*" element={<RootGate />} />
        </Routes>
        </Suspense>
      </div>
    </div>
  );
}
