'use client';
import { useEffect, useState } from 'react';

export default function PwaInstall() {
  const [promptEvent, setPromptEvent] = useState<any>(null);
  const [show, setShow] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
    if (standalone || localStorage.getItem('votnet-install-dismissed')) return;
    const ua = navigator.userAgent;
    const ios = /iphone|ipad|ipod/i.test(ua);
    setIsIos(ios);
    const onPrompt = (e: any) => { e.preventDefault(); setPromptEvent(e); setShow(true); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    if (ios) { const t = setTimeout(() => setShow(true), 2500); return () => { clearTimeout(t); window.removeEventListener('beforeinstallprompt', onPrompt); }; }
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (!show) return null;
  const dismiss = () => { localStorage.setItem('votnet-install-dismissed', '1'); setShow(false); };
  const install = async () => {
    if (!promptEvent) return;
    promptEvent.prompt();
    await promptEvent.userChoice;
    setShow(false);
  };
  return (
    <div className="pwa-banner" role="dialog" aria-label="Install Votnet Shop">
      <img src="/icons/icon-192.png" alt="" width={44} height={44} />
      <div className="pwa-copy">
        <strong>Install Votnet Shop</strong>
        <span>{isIos && !promptEvent ? 'Tap Share, then “Add to Home Screen”.' : 'Add it to your home screen for one-tap shopping.'}</span>
      </div>
      {promptEvent && <button className="btn black small" onClick={install}>Install</button>}
      <button className="pwa-close" onClick={dismiss} aria-label="Dismiss">×</button>
    </div>
  );
}
