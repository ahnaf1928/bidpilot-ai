import { Layout } from './components/Layout.tsx';
import { AppProvider } from './context/AppContext.tsx';
import { navigate, usePathname } from './lib/router.ts';
import { AdminPage } from './pages/AdminPage.tsx';
import { ArchitecturePage } from './pages/ArchitecturePage.tsx';
import { AuditPage } from './pages/AuditPage.tsx';
import { DataPage } from './pages/DataPage.tsx';
import { FeaturesPage } from './pages/FeaturesPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { PitchDeckPage } from './pages/PitchDeckPage.tsx';
import { PresentationPage } from './pages/PresentationPage.tsx';
import { SecurityPage } from './pages/SecurityPage.tsx';
import { WorkspacePage } from './pages/WorkspacePage.tsx';

function RouteView({ pathname }: { pathname: string }) {
  const path = pathname.replace(/\/+$/, '') || '/';

  switch (path) {
    case '/':
      return <LandingPage />;
    case '/app':
      return <WorkspacePage />;
    case '/demo-user':
      return <WorkspacePage initialRole="writer" />;
    case '/demo-admin':
      return <AdminPage autoReviewer />;
    case '/admin':
      return <AdminPage />;
    case '/features':
      return <FeaturesPage />;
    case '/data':
      return <DataPage />;
    case '/security':
      return <SecurityPage />;
    case '/architecture':
      return <ArchitecturePage />;
    case '/presentation':
      return <PresentationPage />;
    case '/pitchdeck':
      return <PitchDeckPage />;
    case '/audit':
      return <AuditPage />;
    default:
      return (
        <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
          <div className="font-mono text-xs font-semibold text-indigo-600">404 · Page not found</div>
          <h1 className="text-2xl font-bold text-slate-900">Route &ldquo;{path}&rdquo; does not exist</h1>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
            >
              Go home
            </button>
            <button
              type="button"
              onClick={() => navigate('/app')}
              className="px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Open Workspace
            </button>
          </div>
        </div>
      );
  }
}

export default function App() {
  const pathname = usePathname();
  return (
    <AppProvider>
      <Layout pathname={pathname}>
        <RouteView pathname={pathname} />
      </Layout>
    </AppProvider>
  );
}
