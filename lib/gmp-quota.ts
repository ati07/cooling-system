export const GMP_QUOTA_EXCEEDED_EVENT = 'gmp-quota-exceeded';

declare global {
  interface Window {
    gm_authFailure?: () => void;
    __gmpQuotaListenersInstalled?: boolean;
  }
}

export function installGmpQuotaListeners(): void {
  if (typeof window === 'undefined' || window.__gmpQuotaListenersInstalled) {
    return;
  }
  window.__gmpQuotaListenersInstalled = true;

  const prevAuthFailure = window.gm_authFailure;
  window.gm_authFailure = () => {
    if (typeof prevAuthFailure === 'function') {
      prevAuthFailure();
    }
    window.dispatchEvent(new CustomEvent(GMP_QUOTA_EXCEEDED_EVENT));
  };

  const origError = console.error;
  console.error = (...args: unknown[]) => {
    origError.apply(console, args);
    const msg = args.map((a) => String(a)).join(' ');
    if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
      window.dispatchEvent(new CustomEvent(GMP_QUOTA_EXCEEDED_EVENT));
    }
  };
}
