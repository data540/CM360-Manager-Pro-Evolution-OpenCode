
import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import PlacementGrid from './components/PlacementGrid';
import CreativeGrid from './components/CreativeGrid';
import CampaignGrid from './components/CampaignGrid';
import AdGrid from './components/AdGrid';
import TraffickingAudit from './components/TraffickingAudit';
import QuantcastAudit from './components/QuantcastAudit';
import FormatReportView from './components/FormatReportView';
import TrafficFromFolder from './components/TrafficFromFolder';
import QuantcastNative from './components/QuantcastNative';
import Login from './components/Login';
import SettingsPanel from './components/SettingsPanel';
import GuidePanel from './components/GuidePanel';
import GuideDrawer, { DrawerState } from './components/GuideDrawer';
import { GUIDE_FOR_VIEW } from './services/guide';
import { ChevronRight, HelpCircle, LogOut } from 'lucide-react';

class RootErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: string }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error?.message || 'Unknown runtime error' };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Root runtime error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-2xl w-full bg-slate-900 border border-rose-500/30 rounded-2xl p-6">
            <p className="text-[10px] uppercase tracking-widest text-rose-400 font-bold">Runtime Error</p>
            <h2 className="text-lg font-bold text-white mt-2">The app failed to render.</h2>
            <p className="text-xs text-slate-300 mt-3 font-mono break-all">{this.state.error}</p>
            <p className="text-xs text-slate-500 mt-4">Open browser console (F12) and share the first red error line.</p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const Header: React.FC<{ helpOpen: boolean; onToggleHelp: () => void }> = ({ helpOpen, onToggleHelp }) => {
  const { selectedAdvertiser, selectedCampaign, currentView, user, logout, profileId } = useApp();
  const guideId = currentView === 'Guia' ? undefined : GUIDE_FOR_VIEW[currentView];

  return (
    <header className="top-header h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-950/80 backdrop-blur-md sticky top-0 z-20">
      <div className="header-breadcrumb flex items-center gap-3 text-xs uppercase tracking-[0.14em] font-bold">
        <span className="text-slate-500">{currentView === 'Guia' ? 'Guía' : currentView}</span>
        {guideId && (
          <button
            onClick={onToggleHelp}
            className={`header-help -ml-1 flex h-6 w-6 items-center justify-center rounded-full border transition-all ${helpOpen ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300' : 'border-slate-700 text-slate-400 hover:border-emerald-500/60 hover:text-emerald-300'}`}
            title={helpOpen ? 'Cerrar la guía de esta sección' : 'Ver la guía de esta sección'}
            aria-label="Ver la guía de esta sección"
            aria-pressed={helpOpen}
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        )}
        {selectedAdvertiser && (
          <>
            <ChevronRight className="w-3 h-3 text-slate-800" />
            <span className="text-slate-400">{selectedAdvertiser.name}</span>
          </>
        )}
        {selectedCampaign && (
          <>
            <ChevronRight className="w-3 h-3 text-slate-800" />
            <span className="text-blue-500">{selectedCampaign.name}</span>
          </>
        )}
      </div>

      <div className="header-userbar flex items-center gap-4">
        {profileId && (
          <div className="header-profileid flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-full text-xs text-slate-500 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Profile ID: {profileId}
          </div>
        )}
        
        <div className="h-4 w-px bg-slate-800" />
        
        {user && (
          <div className="flex items-center gap-3 pl-4">
             <div className="text-right hidden sm:block">
               <p className="text-xs font-bold text-slate-200 leading-none">{user.name}</p>
               <p className="text-[11px] text-slate-600 leading-none mt-1">{user.email}</p>
             </div>
             <div className="relative">
               <img src={user.picture} className="w-8 h-8 rounded-full border border-slate-700 shadow-xl" alt="Profile" />
               <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-slate-950 rounded-full" />
             </div>
             <button 
               onClick={logout}
               className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 transition-all ml-1"
               title="Logout"
             >
               <LogOut className="w-4 h-4" />
             </button>
          </div>
        )}
      </div>
    </header>
  );
};

const MainContent: React.FC<{ theme: 'dark' | 'light'; onThemeChange: (theme: 'dark' | 'light') => void }> = ({ theme, onThemeChange }) => {
  const { currentView } = useApp();
  const sectionGuide = currentView === 'Guia' ? undefined : GUIDE_FOR_VIEW[currentView];

  // Side panel with the guide of the current section; stays open (or closed) across reloads.
  const [helpOpen, setHelpOpen] = React.useState(() => localStorage.getItem('cm360_guide_drawer') === '1');
  const [drawer, setDrawer] = React.useState<DrawerState | null>(null);
  React.useEffect(() => { localStorage.setItem('cm360_guide_drawer', helpOpen ? '1' : '0'); }, [helpOpen]);
  // Follow the section: when the view changes, show its guide.
  React.useEffect(() => {
    if (sectionGuide) setDrawer({ current: { id: sectionGuide }, history: [] });
  }, [sectionGuide]);
  const closeHelp = React.useCallback(() => setHelpOpen(false), []);

  const renderView = () => {
    switch (currentView) {
      case 'Placements':
        return <PlacementGrid />;
      case 'Campaigns':
        return <CampaignGrid />;
      case 'Creatives':
        return <CreativeGrid />;
      case 'Ads':
        return <AdGrid />;
      case 'Audit':
        return <TraffickingAudit />;
      case 'AuditQuantcast':
        return <QuantcastAudit />;
      case 'FormatReport':
        return <FormatReportView />;
      case 'TrafficFolder':
        return <TrafficFromFolder />;
      case 'QuantcastNative':
        return <QuantcastNative />;
      case 'Guia':
        return <GuidePanel />;
      case 'Settings':
        return <SettingsPanel theme={theme} onThemeChange={onThemeChange} />;
      default:
        return (
          <div className="flex items-center justify-center h-full text-slate-600 italic font-mono text-xs uppercase tracking-tighter">
            System waiting for tool selection...
          </div>
        );
    }
  };

  return (
    <main className="flex-1 flex flex-col overflow-hidden relative">
      <Header helpOpen={helpOpen && !!sectionGuide} onToggleHelp={() => setHelpOpen((open) => !open)} />
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 min-w-0 overflow-hidden relative">
          {renderView()}
        </div>
        {helpOpen && sectionGuide && drawer && (
          <GuideDrawer state={drawer} onChange={setDrawer} onClose={closeHelp} />
        )}
      </div>
    </main>
  );
};

const AppShell: React.FC = () => {
  const { isAuthenticated } = useApp();
  const [theme, setTheme] = React.useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('cm360_theme_mode');
    return saved === 'light' ? 'light' : 'dark';
  });

  React.useEffect(() => {
    localStorage.setItem('cm360_theme_mode', theme);
  }, [theme]);

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <div className={`app-shell ${theme === 'light' ? 'theme-light' : ''} flex h-screen w-screen bg-[#020617] text-slate-100 font-sans overflow-hidden`}>
      <Sidebar />
      <MainContent theme={theme} onThemeChange={setTheme} />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <RootErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </RootErrorBoundary>
  );
};

export default App;
