// Preserve the currently enforced account entitlements. Public copy uses this policy.
export const ENTITLEMENTS = {
  free: {maxMetaAccounts: 3, label: 'Free Tier'},
  starter: {maxMetaAccounts: 10, label: 'Starter ($10)'},
  pro: {maxMetaAccounts: 50, label: 'Pro ($30)'},
} as const;
export const PREMIUM_REQUIRES_PRO = false;
