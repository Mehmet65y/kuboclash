import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { AbilityType } from '../../engine/types';
import { sound } from '../../render/audio';
import { evaluateAchievements } from '../../systems/achievements';
import {
  billing,
  BillingProviderMode,
  finishNativePurchase,
  isLocalDevWebSandbox,
  RestorePurchasesResult,
} from '../../systems/billing';
import {
  ABILITY_CATALOG,
  appendProcessedPurchaseToken,
  hasProcessedPurchaseToken,
  PlayerProfile,
  saveProfile,
} from '../../systems/economy';
import { haptics } from '../../systems/haptics';
import { syncKuboPassState } from '../../systems/kuboPass';
import { breakPiggyBank, KUBO_PIGGY_BANK_BUNDLE } from '../../systems/piggyBank';
import {
  FIRST_PURCHASE_BONUS,
  KUBO_PASS_GOLD_BUNDLE,
  StoreBundle,
  TL_STORE_BUNDLES,
} from '../../systems/storeBundles';
import { getBlockSkinById, getThemeById } from '../../systems/themes';
import type { RewardRevealItem, RewardRevealPayload } from '../RewardRevealModal';

export interface UseBillingFlowParams {
  profileRef: React.MutableRefObject<PlayerProfile>;
  setProfile: React.Dispatch<React.SetStateAction<PlayerProfile>>;
  showToast: (msg: string, explicitTone?: 'success' | 'error' | 'warning') => void;
  setRewardReveal: React.Dispatch<React.SetStateAction<RewardRevealPayload | null>>;
  setPiggyModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export interface UseBillingFlowResult {
  billingMode: BillingProviderMode;
  billingBusy: boolean;
  deliverRestoredPurchases: (
    res: RestorePurchasesResult,
    playerId: string
  ) => Promise<{ restoredOneTimeCount: number; restoredConsumableCount: number }>;
  handlePurchaseKuboPassGoldIap: () => Promise<void>;
  handleBreakPiggyBank: () => Promise<void>;
  handlePurchaseBundle: (bundle: StoreBundle) => Promise<boolean>;
  handleRestorePurchases: () => Promise<void>;
}

/**
 * Encapsulates billing initialization, bundle/IAP purchases, purchase restoration,
 * and native startup/foreground pending purchase recovery.
 *
 * Preserves exact `saveProfile` + `profileRef.current` + `setProfile` ordering
 * for all entitlement deliveries.
 */
export function useBillingFlow({
  profileRef,
  setProfile,
  showToast,
  setRewardReveal,
  setPiggyModalOpen,
}: UseBillingFlowParams): UseBillingFlowResult {
  const [billingMode, setBillingMode] = useState<BillingProviderMode>(() => billing.getMode());
  const [billingBusy, setBillingBusy] = useState(false);
  const recoveryInFlightRef = useRef(false);
  const lastRecoveryAtRef = useRef(0);

  useEffect(() => {
    void billing.initialize(TL_STORE_BUNDLES).then((mode) => setBillingMode(mode));
  }, []);

  const applyBundleEntitlement = (
    bundle: StoreBundle,
    grantFirstBonus = false,
    tokenKey?: string
  ) => {
    const prev = profileRef.current;
    if (tokenKey && hasProcessedPurchaseToken(prev, tokenKey)) {
      return;
    }
    let updated: PlayerProfile;
    if (bundle.oneTimeOnly && prev.purchasedBundles.includes(bundle.id)) {
      updated = appendProcessedPurchaseToken(prev, tokenKey);
    } else {
      const duplicateThemes = (bundle.contents.themes ?? []).filter((t) =>
        prev.unlockedThemes.includes(t)
      ).length;
      const duplicateSkins = (bundle.contents.skins ?? []).filter((s) =>
        prev.unlockedBlockSkins.includes(s)
      ).length;
      // PROP-04 / ADR-0004: Grant +85 trophies per duplicate theme & +25 per duplicate skin in bundles
      const duplicateRebateTrophies = duplicateThemes * 85 + duplicateSkins * 25;
      const nextThemes = Array.from(
        new Set([...prev.unlockedThemes, ...(bundle.contents.themes ?? [])])
      );
      const nextSkins = Array.from(
        new Set([...prev.unlockedBlockSkins, ...(bundle.contents.skins ?? [])])
      );
      const ab = bundle.contents.abilities ?? {};
      const isFirstBonus = grantFirstBonus && prev.purchasedBundles.length === 0;
      const bonusTrophies = isFirstBonus ? FIRST_PURCHASE_BONUS.trophies : 0;
      const bonusBombs = isFirstBonus ? FIRST_PURCHASE_BONUS.bomb : 0;
      const nextVipExpiresAt = bundle.contents.vipDays
        ? Math.max(prev.vipExpiresAt ?? 0, Date.now()) + bundle.contents.vipDays * 86_400_000
        : prev.vipExpiresAt;
      const next: PlayerProfile = {
        ...prev,
        trophies: prev.trophies + (bundle.contents.trophies ?? 0) + bonusTrophies + duplicateRebateTrophies,
        unlockedThemes: nextThemes,
        activeTheme: bundle.contents.themes?.[0] ?? prev.activeTheme,
        unlockedBlockSkins: nextSkins,
        activeBlockSkin: bundle.contents.skins?.[0] ?? prev.activeBlockSkin,
        noAdsUnlocked: prev.noAdsUnlocked || Boolean(bundle.contents.noAds),
        ...(nextVipExpiresAt ? { vipExpiresAt: nextVipExpiresAt } : {}),
        abilities: {
          rotate: prev.abilities.rotate + (ab.rotate ?? 0),
          hold: prev.abilities.hold + (ab.hold ?? 0),
          reroll: prev.abilities.reroll + (ab.reroll ?? 0),
          bomb: prev.abilities.bomb + (ab.bomb ?? 0) + bonusBombs,
        },
        purchasedBundles: Array.from(new Set([...prev.purchasedBundles, bundle.id])),
      };
      updated = appendProcessedPurchaseToken(next, tokenKey);
    }
    const { nextProfile, newlyUnlocked } = evaluateAchievements(updated);
    if (newlyUnlocked.length > 0) {
      sound.playUnlock();
      showToast(`Başarım Açıldı: ${newlyUnlocked[0].title}!`);
    }
    saveProfile(nextProfile);
    profileRef.current = nextProfile;
    setProfile(() => nextProfile);
  };

  const deliverRestoredPurchases = async (
    res: RestorePurchasesResult,
    playerId: string
  ): Promise<{ restoredOneTimeCount: number; restoredConsumableCount: number }> => {
    const unackKeys = new Set<string>();
    for (const item of res.unacknowledgedOneTime) {
      unackKeys.add(item.receipt.purchaseToken || item.receipt.orderId || item.bundle.id);
    }

    const oneTimeCandidates: typeof res.unacknowledgedOneTime = [];
    const seenOneTimeKeys = new Set<string>();
    for (const item of [...(res.restoredOneTimeReceipts ?? []), ...res.unacknowledgedOneTime]) {
      if (!item.bundle.oneTimeOnly) continue;
      const dedupeKey = item.receipt.purchaseToken || item.receipt.orderId || item.bundle.id;
      if (seenOneTimeKeys.has(dedupeKey)) continue;
      seenOneTimeKeys.add(dedupeKey);
      oneTimeCandidates.push(item);
    }

    let restoredOneTimeCount = 0;
    for (const item of oneTimeCandidates) {
      const tokenKey = item.receipt.purchaseToken || item.receipt.orderId;
      const dedupeKey = tokenKey || item.bundle.id;
      const isUnacknowledged = unackKeys.has(dedupeKey);
      const alreadyOwned = profileRef.current.purchasedBundles.includes(item.bundle.id);
      if (
        alreadyOwned &&
        !isUnacknowledged &&
        (!tokenKey || hasProcessedPurchaseToken(profileRef.current, tokenKey))
      ) {
        continue;
      }

      const skipServerCheck = isLocalDevWebSandbox() && item.receipt.mode === 'sandbox';
      if (!skipServerCheck) {
        const verification = await billing.verifyReceiptWithServer(item.receipt, playerId, {
          restoreCheck: true,
        });
        if (!verification.verified) continue;
      }

      const wasOwned = profileRef.current.purchasedBundles.includes(item.bundle.id);
      applyBundleEntitlement(item.bundle, false, tokenKey);
      if (!wasOwned) {
        restoredOneTimeCount += 1;
      }
      if (isUnacknowledged) {
        await finishNativePurchase(item.receipt, false);
      }
    }

    let restoredConsumableCount = 0;
    for (const item of res.pendingConsumables) {
      const tokenKey = item.receipt.purchaseToken || item.receipt.orderId;
      if (hasProcessedPurchaseToken(profileRef.current, tokenKey)) {
        await finishNativePurchase(item.receipt, !item.bundle.oneTimeOnly);
        continue;
      }
      const skipServerCheck = isLocalDevWebSandbox() && item.receipt.mode === 'sandbox';
      if (!skipServerCheck) {
        const verification = await billing.verifyReceiptWithServer(item.receipt, playerId, {
          restoreCheck: true,
        });
        if (!verification.verified) continue;
      }

      if (item.bundle.id === KUBO_PIGGY_BANK_BUNDLE.id) {
        const prev = profileRef.current;
        if (!hasProcessedPurchaseToken(prev, tokenKey)) {
          const broken = breakPiggyBank(prev, { forceMinimumPayout: true });
          const next = broken
            ? appendProcessedPurchaseToken(broken.nextProfile, tokenKey)
            : appendProcessedPurchaseToken(prev, tokenKey);
          saveProfile(next);
          profileRef.current = next;
          setProfile(next);
        }
      } else if (item.bundle.id === KUBO_PASS_GOLD_BUNDLE.id) {
        const prev = profileRef.current;
        if (!hasProcessedPurchaseToken(prev, tokenKey)) {
          const synced = syncKuboPassState(prev.kuboPass);
          const next = appendProcessedPurchaseToken(
            {
              ...prev,
              trophies: prev.trophies + 50,
              kuboPass: { ...synced, goldUnlocked: true },
            },
            tokenKey
          );
          saveProfile(next);
          profileRef.current = next;
          setProfile(next);
        }
      } else {
        applyBundleEntitlement(item.bundle, false, tokenKey);
      }

      restoredConsumableCount += 1;
      await finishNativePurchase(item.receipt, !item.bundle.oneTimeOnly);
    }

    return {
      restoredOneTimeCount,
      restoredConsumableCount,
    };
  };

  const runPendingPurchaseRecoveryRef = useRef<(force?: boolean) => Promise<void>>(async () => {});
  runPendingPurchaseRecoveryRef.current = async (force = false) => {
    if (!Capacitor.isNativePlatform()) return;
    if (recoveryInFlightRef.current) return;
    const now = Date.now();
    if (!force && now - lastRecoveryAtRef.current < 5000) return;

    recoveryInFlightRef.current = true;
    lastRecoveryAtRef.current = now;
    try {
      const res = await billing.restorePurchases([
        ...TL_STORE_BUNDLES,
        KUBO_PIGGY_BANK_BUNDLE,
        KUBO_PASS_GOLD_BUNDLE,
      ]);
      const { restoredOneTimeCount, restoredConsumableCount } = await deliverRestoredPurchases(
        res,
        profileRef.current.id
      );
      const total = restoredOneTimeCount + restoredConsumableCount;
      if (total > 0) {
        sound.playUnlock();
        showToast(`${total} bekleyen satın alma hesabına tanımlandı!`);
      }
    } catch {
      // Ignore transient recovery failures; next foreground/launch will retry
    } finally {
      recoveryInFlightRef.current = false;
    }
  };

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let disposed = false;
    let appListenerHandle: { remove: () => Promise<void> } | null = null;

    void runPendingPurchaseRecoveryRef.current(true);

    void import('@capacitor/app')
      .then(({ App: CapApp }) =>
        CapApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            void runPendingPurchaseRecoveryRef.current(false);
          }
        })
      )
      .then((handle) => {
        if (disposed) {
          void handle.remove();
        } else {
          appListenerHandle = handle;
        }
      })
      .catch(() => {
        // Ignore if @capacitor/app plugin is unavailable
      });

    const onOnline = () => {
      void runPendingPurchaseRecoveryRef.current(false);
    };
    window.addEventListener('online', onOnline);

    return () => {
      disposed = true;
      window.removeEventListener('online', onOnline);
      if (appListenerHandle) {
        void appListenerHandle.remove();
      }
    };
  }, []);

  const handlePurchaseKuboPassGoldIap = async () => {
    if (syncKuboPassState(profileRef.current.kuboPass).goldUnlocked) {
      showToast('Altın Pass zaten aktif.');
      return;
    }
    if (billingBusy) return;
    setBillingBusy(true);
    try {
      const result = await billing.purchaseBundle(KUBO_PASS_GOLD_BUNDLE, profileRef.current.id);
      if (result.status !== 'purchased') {
        showToast(result.errorMessage ?? 'Satın alma iptal edildi.');
        return;
      }
      const tokenKey = result.receipt?.purchaseToken || result.receipt?.orderId;
      const prev = profileRef.current;
      if (!hasProcessedPurchaseToken(prev, tokenKey)) {
        const synced = syncKuboPassState(prev.kuboPass);
        const next = appendProcessedPurchaseToken(
          {
            ...prev,
            trophies: prev.trophies + 50,
            kuboPass: { ...synced, goldUnlocked: true },
          },
          tokenKey
        );
        saveProfile(next);
        profileRef.current = next;
        setProfile(next);
      }
      if (result.receipt) {
        await finishNativePurchase(result.receipt, !KUBO_PASS_GOLD_BUNDLE.oneTimeOnly);
      }
      sound.playNewRecord();
      void haptics.heavy();
      setRewardReveal({
        title: 'Altın Pass Açıldı!',
        subtitle:
          result.mode === 'google_play'
            ? 'Google Play ile Altın Yol ve +50 Kupa hesabına tanımlandı!'
            : 'Test Mağazası ile Altın Yol ve +50 Kupa hesabına tanımlandı!',
        items: [
          { kind: 'pass', label: 'Altın Pass Yolu' },
          { kind: 'trophies', label: '+50 Anında Kupa' },
        ],
      });
    } finally {
      setBillingBusy(false);
    }
  };

  const handleBreakPiggyBank = async () => {
    if (billingBusy) return;
    setBillingBusy(true);
    try {
      const result = await billing.purchaseBundle(KUBO_PIGGY_BANK_BUNDLE, profileRef.current.id);
      if (result.status !== 'purchased') {
        showToast(result.errorMessage ?? 'Satın alma iptal edildi.');
        return;
      }
      const tokenKey = result.receipt?.purchaseToken || result.receipt?.orderId;
      const prev = profileRef.current;
      const fallbackPayout = prev.piggyBank?.storedTrophies ?? 0;
      let payoutAmount = 0;
      if (!hasProcessedPurchaseToken(prev, tokenKey)) {
        const broken = breakPiggyBank(prev, { forceMinimumPayout: true });
        if (broken) {
          payoutAmount = broken.payout;
          const next = appendProcessedPurchaseToken(broken.nextProfile, tokenKey);
          saveProfile(next);
          profileRef.current = next;
          setProfile(next);
        }
      }
      if (result.receipt) {
        await finishNativePurchase(result.receipt, !KUBO_PIGGY_BANK_BUNDLE.oneTimeOnly);
      }
      const displayPayout = payoutAmount || fallbackPayout;
      setPiggyModalOpen(false);
      sound.playNewRecord();
      void haptics.heavy();
      setRewardReveal({
        title: 'Altın Kumbara Kırıldı!',
        subtitle: 'Biriktirdiğin tüm kupalar ana kasana aktarıldı!',
        items: [{ kind: 'trophies', label: `+${displayPayout.toLocaleString('tr-TR')} Kupa` }],
      });
    } finally {
      setBillingBusy(false);
    }
  };

  const handlePurchaseBundle = async (bundle: StoreBundle): Promise<boolean> => {
    if (billingBusy) return false;
    if (bundle.oneTimeOnly && profileRef.current.purchasedBundles.includes(bundle.id)) return false;
    setBillingBusy(true);
    try {
      const result = await billing.purchaseBundle(bundle, profileRef.current.id);
      if (result.status !== 'purchased') {
        showToast(result.errorMessage ?? 'Satın alma iptal edildi.');
        return false;
      }
      const tokenKey = result.receipt?.purchaseToken || result.receipt?.orderId;
      const isFirstPurchase = profileRef.current.purchasedBundles.length === 0;
      sound.playNewRecord();
      void haptics.heavy();
      applyBundleEntitlement(bundle, true, tokenKey);
      if (result.receipt) {
        await finishNativePurchase(result.receipt, !bundle.oneTimeOnly);
      }
      const revealItems: RewardRevealItem[] = [];
      for (const tId of bundle.contents.themes ?? []) {
        revealItems.push({ kind: 'theme', label: `${getThemeById(tId).name} Teması` });
      }
      for (const sId of bundle.contents.skins ?? []) {
        revealItems.push({
          kind: 'skin',
          label: `${getBlockSkinById(sId).name} Blokları`,
          skinId: sId,
        });
      }
      if (bundle.contents.abilities) {
        for (const [abId, qty] of Object.entries(bundle.contents.abilities) as Array<
          [AbilityType, number]
        >) {
          if (qty > 0) {
            const label = ABILITY_CATALOG.find((a) => a.id === abId)?.name ?? abId;
            revealItems.push({ kind: 'ability', label: `+${qty} ${label}`, ability: abId });
          }
        }
      }
      if (bundle.contents.trophies) {
        revealItems.push({
          kind: 'trophies',
          label: `+${bundle.contents.trophies.toLocaleString('tr-TR')} Kupa`,
        });
      }
      if (isFirstPurchase) {
        revealItems.push({
          kind: 'trophies',
          label: `İlk Alışveriş Hediyesi: +${FIRST_PURCHASE_BONUS.trophies} Kupa`,
        });
        revealItems.push({
          kind: 'ability',
          label: `İlk Alışveriş: +${FIRST_PURCHASE_BONUS.bomb} Bomba`,
          ability: 'bomb',
        });
      }
      setRewardReveal({
        title: `${bundle.name} Açıldı!`,
        subtitle:
          result.mode === 'google_play'
            ? 'Google Play satın alımın hesabına tanımlandı.'
            : 'Test Mağazası paketin hesabına tanımlandı!',
        items: revealItems.length > 0 ? revealItems : [{ kind: 'trophies', label: bundle.name }],
      });
      return true;
    } catch {
      showToast('Satın alma sırasında bir hata oluştu.');
      return false;
    } finally {
      setBillingBusy(false);
    }
  };

  const handleRestorePurchases = async () => {
    if (billingBusy) return;
    setBillingBusy(true);
    try {
      const res = await billing.restorePurchases([
        ...TL_STORE_BUNDLES,
        KUBO_PIGGY_BANK_BUNDLE,
        KUBO_PASS_GOLD_BUNDLE,
      ]);
      const { restoredOneTimeCount, restoredConsumableCount } = await deliverRestoredPurchases(
        res,
        profileRef.current.id
      );
      const totalRestored = restoredOneTimeCount + restoredConsumableCount;
      if (totalRestored === 0) {
        if (res.error) {
          showToast(res.error, 'error');
          return;
        }
        if ((res.pendingCount ?? 0) > 0) {
          showToast('Bekleyen ödemen Google Play onayı bekliyor.', 'warning');
          return;
        }
        showToast('Tüm satın alımların zaten güncel.');
        return;
      }
      sound.playUnlock();
      showToast(`${totalRestored} paket başarıyla geri yüklendi!`);
    } finally {
      setBillingBusy(false);
    }
  };

  return {
    billingMode,
    billingBusy,
    deliverRestoredPurchases,
    handlePurchaseKuboPassGoldIap,
    handleBreakPiggyBank,
    handlePurchaseBundle,
    handleRestorePurchases,
  };
}
