import { useCallback, useEffect, useRef, useState } from 'react';
import { describeLocationError } from '@/features/onboarding';
import { useFarm } from '@/features/farm';
import { searchPlaces, type PlaceResult } from '@/services/weather/openMeteo';
import type { FarmLocation } from '@/types';
import {
  getDeviceLocation,
  openLocationSettings,
  getPermissionState,
  requestPermission,
} from './device';
import { fromPlace } from './logic';

/**
 * Where the "Use my current location" flow is:
 * - `explain`: our explanation, shown before the system prompt
 * - `locating`: asking the system and reading the position
 * - `blocked`: the system will not prompt again; only Settings can change it
 * - `denied`, `services_off`, `unavailable`: a message, with the typed search still available
 * - `confirm`: a place is shown for the user to confirm (from the device or from a search)
 */
export type LocationStep =
  | 'idle'
  | 'explain'
  | 'locating'
  | 'blocked'
  | 'denied'
  | 'services_off'
  | 'unavailable'
  | 'confirm';

const MIN_QUERY = 2;

/**
 * State and actions for the farm location screen. Nothing is saved until `save` runs on a
 * confirmed place, and the system permission prompt only shows from `continueDevice`.
 */
export function useLocationSetup() {
  const { farm, setLocationDetails } = useFarm();
  const [step, setStep] = useState<LocationStep>('idle');
  const [candidate, setCandidate] = useState<FarmLocation | null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Async work that ends after the screen is gone, or after a newer request, is dropped.
  const alive = useRef(true);
  const latest = useRef({ device: 0, search: 0 });
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  /** Step 1 of the device flow: explain first, or go to Settings if the system will not ask. */
  const startDevice = useCallback(async () => {
    setSaveError(null);
    const state = await getPermissionState().catch(() => 'undetermined' as const);
    if (alive.current) setStep(state === 'blocked' ? 'blocked' : 'explain');
  }, []);

  /** Step 2, from the explanation's Continue button: the only place that prompts. */
  const continueDevice = useCallback(async () => {
    const id = ++latest.current.device;
    const current = () => alive.current && latest.current.device === id;
    setStep('locating');
    try {
      const permission = await requestPermission();
      if (!current()) return;
      if (permission !== 'granted') return setStep(permission === 'blocked' ? 'blocked' : 'denied');
      const place = await getDeviceLocation();
      if (!current()) return;
      setCandidate(place);
      setStep('confirm');
    } catch (error) {
      if (!current()) return;
      const code = error instanceof Error ? error.message : '';
      setStep(
        code === 'location_services_disabled'
          ? 'services_off'
          : code === 'location_permission_denied'
            ? 'denied'
            : 'unavailable',
      );
    }
  }, []);

  const search = useCallback(async () => {
    const text = query.trim();
    if (text.length < MIN_QUERY) {
      setSearchError('Enter a zip code or a city name.');
      return setResults(null);
    }
    const id = ++latest.current.search;
    setSearching(true);
    setSearchError(null);
    try {
      const found = await searchPlaces(text);
      if (alive.current && latest.current.search === id) setResults(found);
    } catch {
      if (alive.current && latest.current.search === id) {
        setResults(null);
        setSearchError('Could not search right now. Check your connection and try again.');
      }
    } finally {
      if (alive.current && latest.current.search === id) setSearching(false);
    }
  }, [query]);

  const changeQuery = useCallback((text: string) => {
    setQuery(text);
    setSearchError(null);
  }, []);

  /** Shows a search result for confirmation. */
  const choosePlace = useCallback(
    (place: PlaceResult) => {
      setSaveError(null);
      setCandidate(fromPlace(place, query));
      setStep('confirm');
    },
    [query],
  );

  const cancel = useCallback(() => {
    setCandidate(null);
    setSaveError(null);
    setStep('idle');
  }, []);

  /** Saves the confirmed place as the farm's location. Resolves to whether it was saved. */
  const save = useCallback(async (): Promise<boolean> => {
    if (!candidate) return false;
    setSaving(true);
    setSaveError(null);
    try {
      await setLocationDetails(candidate);
      return true;
    } catch (error) {
      if (alive.current) setSaveError(describeLocationError(error));
      return false;
    } finally {
      if (alive.current) setSaving(false);
    }
  }, [candidate, setLocationDetails]);

  return {
    farm,
    step,
    candidate,
    query,
    results,
    searching,
    searchError,
    saving,
    saveError,
    startDevice,
    continueDevice,
    openSettings: openLocationSettings,
    changeQuery,
    search,
    choosePlace,
    cancel,
    save,
  };
}
