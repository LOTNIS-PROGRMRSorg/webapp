/** Loads Paystack's payment popup once, only when someone is about to pay. */
export function loadPaystackScript(): Promise<void> {
  if ((window as any).PaystackPop) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const failed = () =>
      reject(new Error('We couldn’t reach the payment provider. Check your connection and try again.'));
    const existing = document.getElementById('paystack-inline-js');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', failed);
      return;
    }
    const script = document.createElement('script');
    script.id = 'paystack-inline-js';
    script.src = 'https://js.paystack.co/v1/inline.js';
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove(); // so the next try loads it afresh
      failed();
    };
    document.body.appendChild(script);
  });
}

const PENDING_KEY = 'lotnis_event_pending';
/** Remember an unconfirmed payment so its page can finish it if the tab was closed mid-confirm. */
export const rememberPayment = (orderId: string, reference: string, token = '') => {
  try {
    sessionStorage.setItem(`${PENDING_KEY}:${orderId}`, JSON.stringify({ reference, token }));
  } catch {
    /* private mode */
  }
};
export const recallPayment = (orderId: string): { reference: string; token: string } | null => {
  try {
    const v = sessionStorage.getItem(`${PENDING_KEY}:${orderId}`);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
};
export const forgetPayment = (orderId: string) => {
  try {
    sessionStorage.removeItem(`${PENDING_KEY}:${orderId}`);
  } catch {
    /* ignore */
  }
};

/** True when the server checked with the provider and the money definitely did not move, so paying again is safe. */
export const paymentFailed = (e: unknown) =>
  /status:\s*(failed|abandoned|reversed)/i.test(e instanceof Error ? e.message : '');
