import {atomicCreditChange} from './creditLedger';
import {ENTITLEMENTS} from './entitlements';
import { getDb } from './db';
import { isDatabaseEnabled } from './config';

export type ActionType =
  | 'caption_generation'
  | 'standard_voiceover'
  | 'premium_voiceover'
  | 'social_schedule'
  | 'full_automation'
  | 'welcome_bonus'
  | 'topup_starter'
  | 'topup_pro'
  | 'admin_adjustment';

export type UserTier = 'free' | 'starter' | 'pro';

// Deduction rules per Price_Planning.md:
// Caption & Hashtags = 1 Credit ($0.015)
// Standard Voiceover (Gemini/Fish) = 2 Credits ($0.030)
// Premium Voiceover (ElevenLabs) = 4 Credits ($0.060)
// Social Media Scheduling (Meta) = 1 Credit ($0.015)
// FULL 1-CLICK AUTOMATION = 5 Credits ($0.075)
export const ACTION_CREDIT_COSTS: Record<ActionType, number> = {
  caption_generation: 1,
  standard_voiceover: 2,
  premium_voiceover: 4,
  social_schedule: 1,
  full_automation: 5,
  welcome_bonus: 0,
  topup_starter: 0,
  topup_pro: 0,
  admin_adjustment: 0,
};

export const TIER_LIMITS = ENTITLEMENTS;

export interface WalletState {
  availableCredits: number;
  tier: UserTier;
}

export interface VerificationResult {
  ok: boolean;
  requiredCredits: number;
  availableCredits: number;
  tier: UserTier;
  error?: string;
  code?: 'INSUFFICIENT_CREDITS' | 'TIER_RESTRICTED' | 'UNAUTHENTICATED' | 'DB_UNAVAILABLE';
}

/**
 * Fetch a user's current wallet balance and tier from Neon DB.
 */
export async function getUserWallet(userId: string): Promise<WalletState> {
  const sql = getDb();
  if (!sql) {
    throw new Error('Account storage is unavailable.');
  }

  const rows = await sql`
    SELECT available_credits, tier 
    FROM users 
    WHERE id = ${userId} 
    LIMIT 1
  `;

  if (!rows || rows.length === 0) {
    return { availableCredits: 0, tier: 'free' };
  }

  return {
    availableCredits: Number(rows[0].available_credits ?? 0),
    tier: (rows[0].tier as UserTier) || 'free',
  };
}

/**
 * Verify if the user has sufficient credits before executing an API action.
 */
export async function verifyCreditBalance(
  userId: string,
  actionType: ActionType,
  customAmount?: number
): Promise<VerificationResult> {
  if (!isDatabaseEnabled()) {
    return {
      ok: true,
      requiredCredits: customAmount !== undefined ? customAmount : (ACTION_CREDIT_COSTS[actionType] || 0),
      availableCredits: 999,
      tier: 'pro',
    };
  }

  const wallet = await getUserWallet(userId);
  const requiredCredits = customAmount !== undefined ? customAmount : (ACTION_CREDIT_COSTS[actionType] || 0);

  // Check 1: Premium Voiceover (ElevenLabs) tier check
  if (actionType === 'premium_voiceover' && wallet.tier === 'free' && wallet.availableCredits < requiredCredits) {
    return {
      ok: false,
      requiredCredits,
      availableCredits: wallet.availableCredits,
      tier: wallet.tier,
      code: 'TIER_RESTRICTED',
      error: `ElevenLabs premium voice requires at least ${requiredCredits} credits. Please top up your wallet.`,
    };
  }

  // Check 2: Balance check
  if (wallet.availableCredits < requiredCredits) {
    return {
      ok: false,
      requiredCredits,
      availableCredits: wallet.availableCredits,
      tier: wallet.tier,
      code: 'INSUFFICIENT_CREDITS',
      error: `Insufficient credits. You need ${requiredCredits} credit${requiredCredits > 1 ? 's' : ''}, but have ${wallet.availableCredits}. Please top up to proceed.`,
    };
  }

  return {
    ok: true,
    requiredCredits,
    availableCredits: wallet.availableCredits,
    tier: wallet.tier,
  };
}

/**
 * Atomically deduct credits from user's wallet and log transaction in credit_history ledger.
 */
export async function deductCredits(
  userId: string,
  actionType: ActionType,
  options: {
    description?: string;
    referenceId?: string | null;
    metadata?: Record<string, any>;
    customAmount?: number;
  } = {}
): Promise<{ success: boolean; balanceAfter: number; creditsDeducted: number }> {
  const amount=options.customAmount??ACTION_CREDIT_COSTS[actionType];
  if(!Number.isSafeInteger(amount)||amount<0)throw new Error('Invalid credit amount.');
  if(!isDatabaseEnabled())return {success:true,balanceAfter:999,creditsDeducted:amount};
  if(amount===0)return {success:true,balanceAfter:(await getUserWallet(userId)).availableCredits,creditsDeducted:0};
  const result=await atomicCreditChange(userId,-amount,actionType,options.description||actionType,options.referenceId??null,options.metadata||{});
  return {success:true,balanceAfter:result.balance,creditsDeducted:result.replayed?0:amount};
}

/**
 * Add credits to user wallet (e.g. from PayFast / Swich top-up or bonus) and record ledger entry.
 */
export async function addCredits(
  userId: string,
  amount: number,
  tierUpgrade?: UserTier,
  options: {
    actionType?: ActionType;
    description?: string;
    referenceId?: string | null;
    metadata?: Record<string, any>;
  } = {}
): Promise<{ success: boolean; balanceAfter: number; newTier: UserTier; creditsAdded: number }> {
  if(!Number.isSafeInteger(amount)||amount<=0)throw new Error('Invalid credit amount.');
  const result=await atomicCreditChange(userId,amount,options.actionType||'admin_adjustment',options.description||'Wallet top-up',options.referenceId??null,options.metadata||{},tierUpgrade);
  return {success:true,balanceAfter:result.balance,newTier:result.tier,creditsAdded:result.replayed?0:amount};
}

/**
 * Check if the user is allowed to connect another Meta (Facebook/Instagram) page based on their tier.
 */
export async function checkMetaAccountLimit(
  userId: string,
  targetPageId?: string
): Promise<{ allowed: boolean; currentCount: number; maxAllowed: number; tier: UserTier; error?: string }> {
  const sql = getDb();
  if (!sql) {
    return { allowed: true, currentCount: 0, maxAllowed: 50, tier: 'pro' };
  }

  const wallet = await getUserWallet(userId);
  const maxAllowed = TIER_LIMITS[wallet.tier]?.maxMetaAccounts || 3;

  // Count existing active pages excluding the one being updated (if updating)
  const countRows = await sql`
    SELECT COUNT(*) as count 
    FROM facebook_pages 
    WHERE user_id = ${userId} 
      AND is_active = TRUE
      AND (${targetPageId || null}::text IS NULL OR page_id != ${targetPageId})
  `;

  const currentCount = Number(countRows[0]?.count || 0);

  if (currentCount >= maxAllowed) {
    const upgradePrompt =
      wallet.tier === 'free'
        ? 'Please top up to Starter (10 accounts) or Pro (50 accounts) to link more pages.'
        : wallet.tier === 'starter'
          ? 'Please top up to Pro (50 accounts) to link more pages.'
          : wallet.tier === 'pro'
            ? 'You have reached the maximum account limit for your current plan.'
            : 'Please upgrade your plan to link more pages.';

    return {
      allowed: false,
      currentCount,
      maxAllowed,
      tier: wallet.tier,
      error: `Your current ${TIER_LIMITS[wallet.tier].label} allows linking up to ${maxAllowed} Meta account${maxAllowed > 1 ? 's' : ''}. ${upgradePrompt}`,
    };
  }

  return {
    allowed: true,
    currentCount,
    maxAllowed,
    tier: wallet.tier,
  };
}
