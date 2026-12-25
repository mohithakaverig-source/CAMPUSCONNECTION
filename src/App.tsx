import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { Toast } from './components/Toast';
import { useCampusStore } from './hooks/useCampusStore';
import type { RouteView } from './types/campus';
import { AuthView } from './views/AuthView';
import { DashboardView } from './views/DashboardView';
import { HomeView } from './views/HomeView';
import { ItemDetailsView } from './views/ItemDetailsView';
import { ReportFormView } from './views/ReportFormView';
import { SearchItemsView } from './views/SearchItemsView';

export default function App() {
  const store = useCampusStore();
  const [currentView, setCurrentView] = useState<RouteView>('home');
  const [previousView, setPreviousView] = useState<RouteView>('search');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [searchSeedQuery, setSearchSeedQuery] = useState('');

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#/, '');
      if (!hash || hash === 'home') {
        setCurrentView('home');
      } else if (hash.startsWith('item/')) {
        setSelectedItemId(hash.slice(5));
        setCurrentView('item-details');
      } else if (hash.startsWith('edit/')) {
        setEditingItemId(hash.slice(5));
        setCurrentView('edit-item');
      } else if (
        hash === 'search' ||
        hash === 'report-lost' ||
        hash === 'report-found' ||
        hash === 'dashboard' ||
        hash === 'auth'
      ) {
        setCurrentView(hash);
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const navigate = useCallback(
    (view: RouteView, options?: { scrollTo?: string; itemId?: string }) => {
      if (view === 'item-details' && options?.itemId) {
        setPreviousView(
          currentView === 'item-details' || currentView === 'edit-item'
            ? 'search'
            : currentView,
        );
        setSelectedItemId(options.itemId);
        window.location.hash = `item/${options.itemId}`;
      } else if (view === 'edit-item' && options?.itemId) {
        setEditingItemId(options.itemId);
        window.location.hash = `edit/${options.itemId}`;
      } else {
        window.location.hash = view === 'home' ? '' : view;
      }
      setCurrentView(view);

      if (options?.scrollTo) {
        window.setTimeout(() => {
          document
            .getElementById(options.scrollTo!)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [currentView],
  );

  const handleSearchSubmit = useCallback(
    (query: string) => {
      setSearchSeedQuery(query);
      navigate('search');
    },
    [navigate],
  );

  const handleSelectItem = useCallback(
    (itemId: string) => {
      navigate('item-details', { itemId });
    },
    [navigate],
  );

  const handleEditItem = useCallback(
    (itemId: string) => {
      navigate('edit-item', { itemId });
    },
    [navigate],
  );

  const selectedItem = store.items.find((i) => i.itemId === selectedItemId);
  const editingItem = store.items.find((i) => i.itemId === editingItemId);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      <Navbar
        currentView={currentView}
        currentUser={store.currentUser}
        onNavigate={navigate}
      />

      <main className="flex-1">
        {currentView === 'home' && (
          <HomeView
            items={store.items}
            loadingItems={store.loadingItems}
            dataError={store.dataError}
            stats={store.stats}
            onRetryLoad={() => void store.loadItems()}
            onNavigate={navigate}
            onSearchSubmit={handleSearchSubmit}
            onSelectItem={handleSelectItem}
          />
        )}

        {currentView === 'search' && (
          <SearchItemsView
            key={searchSeedQuery}
            items={store.items}
            loadingItems={store.loadingItems}
            dataError={store.dataError}
            initialQuery={searchSeedQuery}
            onRetryLoad={() => void store.loadItems()}
            onSelectItem={handleSelectItem}
            onNavigate={navigate}
          />
        )}

        {currentView === 'report-lost' && (
          <ReportFormView
            key="report-lost"
            mode="lost"
            currentUser={store.currentUser}
            allItems={store.items}
            onSubmitReport={store.createItem}
            onSelectItem={handleSelectItem}
            onNavigate={navigate}
            onResendVerification={store.resendVerificationEmail}
            onRefreshVerification={store.refreshVerificationStatus}
          />
        )}

        {currentView === 'report-found' && (
          <ReportFormView
            key="report-found"
            mode="found"
            currentUser={store.currentUser}
            allItems={store.items}
            onSubmitReport={store.createItem}
            onSelectItem={handleSelectItem}
            onNavigate={navigate}
            onResendVerification={store.resendVerificationEmail}
            onRefreshVerification={store.refreshVerificationStatus}
          />
        )}

        {currentView === 'edit-item' && (
          <ReportFormView
            key={`edit-${editingItemId ?? 'none'}-${editingItem ? 'loaded' : 'loading'}`}
            mode="edit"
            editingItem={editingItem}
            loadingItems={store.loadingItems}
            currentUser={store.currentUser}
            allItems={store.items}
            onSubmitReport={(payload) =>
              store.editItem(editingItemId!, payload)
            }
            onSelectItem={handleSelectItem}
            onNavigate={navigate}
            onResendVerification={store.resendVerificationEmail}
            onRefreshVerification={store.refreshVerificationStatus}
          />
        )}

        {currentView === 'item-details' && (
          <ItemDetailsView
            key={selectedItemId ?? 'missing'}
            item={selectedItem}
            loadingItems={store.loadingItems}
            allItems={store.items}
            claims={store.claims}
            currentUser={store.currentUser}
            onBack={() => navigate(previousView)}
            onSelectItem={handleSelectItem}
            onEditItem={handleEditItem}
            onDeleteItem={store.deleteItem}
            onSubmitClaim={store.submitClaim}
            onNavigate={navigate}
          />
        )}

        {currentView === 'dashboard' && (
          <DashboardView
            items={store.items}
            claims={store.claims}
            currentUser={store.currentUser}
            loadingItems={store.loadingItems}
            loadingClaims={store.loadingClaims}
            userAlerts={store.userAlerts}
            onSelectItem={handleSelectItem}
            onEditItem={handleEditItem}
            onUpdateItemStatus={store.updateItemStatus}
            onDeleteItem={store.deleteItem}
            onDecideClaim={store.decideClaim}
            onWithdrawClaim={store.withdrawClaim}
            onResendVerification={store.resendVerificationEmail}
            onRefreshVerification={store.refreshVerificationStatus}
            onNavigate={navigate}
          />
        )}

        {currentView === 'auth' && (
          <AuthView
            currentUser={store.currentUser}
            onSignInWithGoogle={store.signInWithGoogle}
            onSignInWithEmail={store.signInWithEmail}
            onRegisterWithEmail={store.registerWithEmail}
            onResendVerification={store.resendVerificationEmail}
            onRefreshVerification={store.refreshVerificationStatus}
            onSignOut={store.signOutUser}
            onNavigate={navigate}
          />
        )}
      </main>

      <Footer onNavigate={navigate} />
      <Toast toast={store.toast} onDismiss={store.dismissToast} />
    </div>
  );
}
