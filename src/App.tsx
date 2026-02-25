import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { UnlockScreen } from './screens/UnlockScreen';
import { VaultScreen } from './screens/VaultScreen';
import './styles/global.css';

type AppView = 'loading' | 'unlock' | 'vault';

function App() {
  const [view, setView] = useState<AppView>('loading');
  const [vaultExists, setVaultExists] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const exists = await invoke<boolean>('check_vault_exists');
        setVaultExists(exists);
        setView('unlock');
      } catch (e) {
        console.error('Init error:', e);
        setView('unlock');
      }
    })();
  }, []);

  if (view === 'loading') {
    return (
      <div style={{
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-primary)',
        color: 'var(--text-muted)',
      }}>
        Loading...
      </div>
    );
  }

  if (view === 'vault') {
    return <VaultScreen onLocked={() => { setView('unlock'); setVaultExists(true); }} />;
  }

  return (
    <UnlockScreen
      vaultExists={vaultExists}
      onUnlocked={() => setView('vault')}
    />
  );
}

export default App;
