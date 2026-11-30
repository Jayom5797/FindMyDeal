import { ReactNode, useEffect, useState } from 'react';
import { isLocalMode, isSignedIn, signOut } from './auth';
import { Brand } from './components';
import { IconArrow, IconBag, IconChat, IconClose, IconLogout, IconMenu } from './icons';
import { AgreementPage } from './pages/AgreementPage';
import { CasesPage } from './pages/CasesPage';
import { SignInPage } from './pages/SignInPage';
import { WhatsAppPage } from './pages/WhatsAppPage';
import { Workspace } from './pages/Workspace';
import s from './ui.module.css';
/** Minimal history router: /, /cases/:id, /agreement/:token (public, for dealers). */
export function navigate(path: string): void {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
function usePath(): string {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const on = (): void => setPath(window.location.pathname);
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  return path;
}
export function App() {
  const path = usePath();
  const [signedIn, setSignedIn] = useState(isSignedIn());
  const [menuOpen, setMenuOpen] = useState(false);
  const agreement = /^\/agreement\/([A-Za-z0-9_-]+)$/.exec(path);
  const caseMatch = /^\/cases\/([A-Za-z0-9_-]+)$/.exec(path);
  useEffect(() => setMenuOpen(false), [path, signedIn]);

  if (agreement) {
    return (
      <div className={s.app}>
        <header className={s.lightBar}><Brand size="lg" onClick={() => navigate('/')} /></header>
        <main className={s.main} id="main"><AgreementPage token={agreement[1]} /></main>
      </div>
    );
  }
  if (!signedIn) {
    return <div className={s.app}><main id="main"><SignInPage onSignedIn={() => setSignedIn(true)} /></main></div>;
  }

  const onWhatsApp = path === '/whatsapp';
  const local = isLocalMode();
  const doSignOut = (): void => { signOut(); setSignedIn(false); navigate('/'); };
  const links: { label: string; short: string; icon: ReactNode; on: boolean; go: () => void }[] = [
    { label: 'My purchases', short: 'Purchases', icon: <IconBag />, on: !onWhatsApp, go: () => navigate('/') },
    { label: 'WhatsApp', short: 'WhatsApp', icon: <IconChat />, on: onWhatsApp, go: () => navigate('/whatsapp') },
  ];
  return (
    <div className={`${s.app} ${s.shell}`}>
      <nav className={s.rail} aria-label="Main">
        <Brand compact onClick={() => navigate('/')} />
        {links.map((l) => (
          <button key={l.label} className={`${s.railBtn} ${l.on ? s.railOn : ''}`} aria-current={l.on ? 'page' : undefined} onClick={l.go}>
            <span className={s.railIcon}>{l.icon}</span>{l.short}
          </button>
        ))}
        <span className={s.spacer} />
        {local
          ? <span className={`${s.tag} ${s.gray}`} title="No sign-in in local mode. Integrations without a key show 'key not set'.">Local mode</span>
          : <button className={s.railBtn} onClick={doSignOut}><span className={s.railIcon}><IconLogout /></span>Sign out</button>}
      </nav>
      <header className={s.mobileBar}>
        <Brand onClick={() => navigate('/')} />
        <button className={s.iconBtn} aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><IconMenu /></button>
      </header>
      {menuOpen && <MobileMenu links={links} onSignOut={local ? null : doSignOut} onClose={() => setMenuOpen(false)} />}
      <main className={`${s.main} ${caseMatch ? s.mainWide : ''}`} id="main">
        {onWhatsApp ? <WhatsAppPage />
          : caseMatch ? <Workspace caseId={caseMatch[1]} onSessionExpired={() => setSignedIn(false)} />
            : <CasesPage />}
      </main>
    </div>
  );
}
/** Full-screen phone menu with large tap targets. */
function MobileMenu({ links, onSignOut, onClose }: { links: { label: string; on: boolean; go: () => void }[]; onSignOut: (() => void) | null; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, []);
  return (
    <div className={s.menu} role="dialog" aria-modal="true" aria-label="Menu">
      <div className={s.menuTop}>
        <Brand onDark onClick={() => { onClose(); navigate('/'); }} />
        <button className={s.iconBtn} aria-label="Close menu" autoFocus onClick={onClose}><IconClose /></button>
      </div>
      <ul className={s.menuList}>
        {links.map((l) => (
          <li key={l.label}><button className={`${s.menuItem} ${l.on ? s.menuItemOn : ''}`} aria-current={l.on ? 'page' : undefined} onClick={() => { onClose(); l.go(); }}>{l.label}<IconArrow /></button></li>
        ))}
        {onSignOut && <li><button className={s.menuItem} onClick={() => { onClose(); onSignOut(); }}>Sign out<IconArrow /></button></li>}
      </ul>
      <div className={s.menuFoot}>
        <div className={s.menuFootTitle}>You stay in control</div>
        <p>No order is placed and no money moves without your action. FindMyDeal never pays or signs on your behalf.</p>
      </div>
    </div>
  );
}
