/**
 * Root hook consolidating MandiSetu state, price feed, validation, and callbacks.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LogisticsInputs } from '../components/WeightStepper.js';
import { DEFAULT_LOGISTICS, UI_CONFIG, WEIGHT_BOUNDS } from '../config/constants.js';
import { createPluralTranslator, createTranslator } from '../i18n/index.js';
import { buildRankingExplanation } from '../lib/explainability.js';
import { formatInr } from '../lib/format.js';
import {
  buildMandiCards,
  computeCropPriceRanges,
  getGradesForCrop,
  type MandiCardViewModel,
  type VillageHub,
} from '../lib/marketCatalog.js';
import { validateNetRealizationParams } from '../lib/validate.js';
import { speakText } from '../lib/voice.js';
import type { Language, SupportedCrop, VerifiedBuyerItem } from '../types/index.js';
import { useDebouncedValue } from './useDebouncedValue.js';
import { useFirstRunGuide } from './useFirstRunGuide.js';
import { usePrices } from './usePrices.js';
import { useSellingRequests } from './useSellingRequests.js';

const INITIAL_INPUTS: LogisticsInputs = {
  quantity: DEFAULT_LOGISTICS.quantity,
  grade: 'ALL',
  transportCostPerTrip: DEFAULT_LOGISTICS.transportCostPerTrip,
  handlingPerUnit: DEFAULT_LOGISTICS.handlingPerUnit,
  commissionPercent: DEFAULT_LOGISTICS.commissionPercent,
  truckCapacity: DEFAULT_LOGISTICS.truckCapacity,
  farmerNotes: '',
};

function useToastAutoClear(toastMsg: string | null, clearToast: () => void) {
  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(clearToast, UI_CONFIG.voiceToastMs);
    return () => window.clearTimeout(timer);
  }, [toastMsg, clearToast]);
}

function useDerivedMandiData(args: {
  crop: SupportedCrop;
  village: VillageHub;
  debouncedInputs: LogisticsInputs;
  sourceRows: ReturnType<typeof usePrices>['rows'];
  language: Language;
}) {
  const { crop, village, debouncedInputs, sourceRows, language } = args;
  const grades = useMemo(() => getGradesForCrop(crop, sourceRows), [crop, sourceRows]);
  const priceRanges = useMemo(() => computeCropPriceRanges(crop, sourceRows), [crop, sourceRows]);
  const isWeightInRange =
    Number.isFinite(debouncedInputs.quantity) &&
    debouncedInputs.quantity >= WEIGHT_BOUNDS.min &&
    debouncedInputs.quantity <= WEIGHT_BOUNDS.max;

  const paramValidation = useMemo(
    () =>
      validateNetRealizationParams({
        quantity: isWeightInRange ? debouncedInputs.quantity : 0,
        truckCapacity: debouncedInputs.truckCapacity,
        transportCostPerTrip: debouncedInputs.transportCostPerTrip,
        handlingPerUnit: debouncedInputs.handlingPerUnit,
        commissionPercent: debouncedInputs.commissionPercent,
      }),
    [debouncedInputs, isWeightInRange],
  );

  const { cards, excludedMarkets } = useMemo(() => {
    if (!isWeightInRange || !paramValidation.ok || !paramValidation.value) {
      return { cards: [], excludedMarkets: [] };
    }
    return buildMandiCards({
      crop,
      grade: debouncedInputs.grade,
      village,
      params: paramValidation.value,
      sourceRows,
    });
  }, [crop, debouncedInputs.grade, village, isWeightInRange, paramValidation, sourceRows]);

  const explanation = useMemo(() => buildRankingExplanation(cards, language), [cards, language]);
  return {
    grades,
    priceRanges,
    isWeightInRange,
    paramValidation,
    cards,
    excludedMarkets,
    explanation,
  };
}

interface MandiCallbackDeps {
  crop: SupportedCrop;
  quantity: number;
  language: Language;
  t: ReturnType<typeof createTranslator>;
  setCrop: (c: SupportedCrop) => void;
  setInputs: React.Dispatch<React.SetStateAction<LogisticsInputs>>;
  setToastMsg: (msg: string | null) => void;
  addRequest: ReturnType<typeof useSellingRequests>['addRequest'];
  onTabSwitchToOrders: () => void;
}

function buildRequestInput(opts: {
  crop: SupportedCrop;
  quantity: number;
  mandiSuffix: string;
  card: MandiCardViewModel;
  channel: 'solo' | 'pool';
  buyer?: VerifiedBuyerItem;
}) {
  const { crop, quantity, mandiSuffix, card, channel, buyer } = opts;
  return {
    crop,
    quantity,
    targetMandi: `${card.row.market} ${mandiSuffix}`,
    channel,
    buyerName: buyer?.name,
    estimatedNet: card.netRealization,
    provenance: {
      commodity: card.row.commodity,
      grade: card.row.grade,
      unit: card.row.unit,
      date: card.row.date,
      source: card.row.source,
    },
  };
}

function useMandiCallbacks(args: MandiCallbackDeps) {
  const {
    crop,
    quantity,
    language,
    t,
    setCrop,
    setInputs,
    setToastMsg,
    addRequest,
    onTabSwitchToOrders,
  } = args;
  const handleInputChange = useCallback(
    <K extends keyof LogisticsInputs>(field: K, value: LogisticsInputs[K]) => {
      setInputs((prev) => ({ ...prev, [field]: value }));
    },
    [setInputs],
  );
  const handleCropChange = useCallback(
    (nextCrop: SupportedCrop) => {
      setCrop(nextCrop);
      setInputs((prev) => ({ ...prev, grade: 'ALL' }));
    },
    [setCrop, setInputs],
  );
  const handleSpeakCard = useCallback(
    (card: MandiCardViewModel) => {
      const msg = `${card.row.market} ${t('mandiSuffix')}, ${card.distanceKm} ${t('distanceUnit')}. ${t('takeHomeLabel')} ${formatInr(card.netRealization, language)}. ${t('estimatesNotGuaranteedNote')}`;
      speakText(msg, language);
    },
    [language, t],
  );
  const handleCreateSellingRequest = useCallback(
    (card: MandiCardViewModel, channel: 'solo' | 'pool' = 'solo', buyer?: VerifiedBuyerItem) => {
      addRequest(
        buildRequestInput({ crop, quantity, mandiSuffix: t('mandiSuffix'), card, channel, buyer }),
      );
      setToastMsg(t('requestCreatedMsg'));
      onTabSwitchToOrders();
    },
    [addRequest, crop, quantity, onTabSwitchToOrders, setToastMsg, t],
  );
  return { handleInputChange, handleCropChange, handleSpeakCard, handleCreateSellingRequest };
}

function useCoreState() {
  const [language, setLanguage] = useState<Language>('mr');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [village, setVillage] = useState<VillageHub>('niphad');
  const [crop, setCrop] = useState<SupportedCrop>('Onion');
  const [inputs, setInputs] = useState<LogisticsInputs>(INITIAL_INPUTS);
  const t = useMemo(() => createTranslator(language), [language]);
  const tPlural = useMemo(() => createPluralTranslator(language), [language]);
  const debouncedInputs = useDebouncedValue(inputs, UI_CONFIG.inputDebounceMs);
  const priceFeed = usePrices(crop);
  const { requests, addRequest, advanceRequest } = useSellingRequests();
  const [guideDismissed, dismissGuide] = useFirstRunGuide();
  const todayIsoDate = useMemo(
    () => new Date().toISOString().slice(0, UI_CONFIG.isoDateLength),
    [],
  );
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const clearToast = useCallback(() => setToastMsg(null), []);
  useToastAutoClear(toastMsg, clearToast);
  return {
    language,
    setLanguage,
    toastMsg,
    setToastMsg,
    village,
    setVillage,
    crop,
    setCrop,
    inputs,
    setInputs,
    debouncedInputs,
    priceFeed,
    requests,
    addRequest,
    advanceRequest,
    guideDismissed,
    dismissGuide,
    todayIsoDate,
    t,
    tPlural,
  };
}

/** Manages app language, crop/logistics inputs, selling workflow, and derived mandi cards. */
export function useMandiAppState(onTabSwitchToOrders: () => void) {
  const core = useCoreState();
  const derived = useDerivedMandiData({
    crop: core.crop,
    village: core.village,
    debouncedInputs: core.debouncedInputs,
    sourceRows: core.priceFeed.rows,
    language: core.language,
  });
  const callbacks = useMandiCallbacks({
    crop: core.crop,
    quantity: core.debouncedInputs.quantity,
    language: core.language,
    t: core.t,
    setCrop: core.setCrop,
    setInputs: core.setInputs,
    setToastMsg: core.setToastMsg,
    addRequest: core.addRequest,
    onTabSwitchToOrders,
  });
  return { ...core, ...derived, ...callbacks };
}
