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

  const GMP_ERROR_PATTERNS = [
    'OverQuotaMapError',
    'QuotaExceededError',
    'ApiNotActivatedMapError',
    'RefererNotAllowedMapError',
    'InvalidKeyMapError',
  ];

  const origError = console.error;
  console.error = (...args: unknown[]) => {
    const msg = args.map((a) => String(a)).join(' ');
    const matched = GMP_ERROR_PATTERNS.find((p) => msg.includes(p));
    if (matched) {
      // Replace the noisy raw Maps error with one clean line, then trigger fallback.
      origError.call(console, `[Maps] ${matched} — switching to schematic view. Enable the Maps JavaScript API in Google Cloud Console to use the live map.`);
      window.dispatchEvent(new CustomEvent(GMP_QUOTA_EXCEEDED_EVENT));
    } else {
      origError.apply(console, args);
    }
  };
}
