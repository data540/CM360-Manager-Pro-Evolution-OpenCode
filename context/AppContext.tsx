
import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { Advertiser, Campaign, Placement, Creative, Ad, ViewType, Site, Status } from '../types';
import { MOCK_ADVERTISERS, MOCK_CAMPAIGNS, MOCK_PLACEMENTS, MOCK_CREATIVES, MOCK_SITES, getForcedDefaultAdLanding, DEFAULT_CLIENT_ID } from '../constants';
import { localDateTimeToIso, scheduleCreativeInAds } from '../services/creativeSchedule';
import { endSession, exchangeCode, readSessionToken, REFRESH_MARGIN_MS, refreshSession, SESSION_SCOPES, type SessionToken } from '../services/session';

interface UserProfile {
  name: string;
  email: string;
  picture: string;
}

interface CmAccount {
  profileId: string;
  accountId: string;
  accountName: string;
}

/**
 * `detachedPlacements`: the Ad also served placements outside the filter, so instead of removing
 * its creatives the filtered placements were taken out of the Ad.
 * `skipped`: same case, but the Ad has other creatives too, so it was left unchanged.
 */
export interface UnassignResult {
  success: boolean;
  error?: string;
  detachedPlacements?: number;
  skipped?: boolean;
}

interface AppContextType {
  advertisers: Advertiser[];
  campaigns: Campaign[];
  campaignsDrafts: { [id: string]: Partial<Campaign> & { isDraft?: boolean } };
  placements: Placement[];
  placementsDrafts: { [id: string]: Placement };
  ads: Ad[];
  adsDrafts: { [id: string]: Partial<Ad> & { isDraft?: boolean } };
  creatives: Creative[];
  creativesDrafts: { [id: string]: Partial<Creative> & { isDraft?: boolean } };
  sites: Site[];
  landingPages: { id: string, name: string, url: string }[];
  
  selectedAdvertiser: Advertiser | null;
  selectedCampaign: Campaign | null;
  selectedAd: Ad | null;
  currentView: ViewType;
  isGlobalSearchActive: boolean;
  
  setSelectedAdvertiser: (adv: Advertiser | null) => void;
  setSelectedCampaign: (camp: Campaign | null) => void;
  setSelectedAd: (ad: Ad | null) => void;
  setCurrentView: (view: ViewType) => void;
  setIsGlobalSearchActive: (active: boolean) => void;
  /** Guide page open in the Guía view (null = the guide index). */
  guideTarget: { id: string; anchor?: string } | null;
  /** Opens the Guía view, on a guide (and heading) or on the index. */
  openGuide: (id?: string, anchor?: string) => void;
  
  addPlacements: (newPlacements: Placement[]) => void;
  updateCampaignDraft: (campaignId: string, changes: Partial<Campaign>) => void;
  updatePlacement: (placement: Placement) => void;
  updatePlacementDraft: (placementId: string, changes: Partial<Placement>) => void;
  updatePlacementName: (placementId: string, newName: string) => void;
  updateAdDraft: (adId: string, changes: Partial<Ad>) => void;
  updateCreativeDraft: (creativeId: string, changes: Partial<Creative>) => void;
  updateAdName: (adId: string, newName: string) => void;
  updateCreativeName: (creativeId: string, newName: string) => void;
  deletePlacement: (id: string) => void;
  publishSelectedDrafts: (placementIds: string[]) => Promise<{success: number, failed: number, results: {id: string, success: boolean, error?: string}[]}>;
  publishSelectedAdDrafts: (adIds: string[]) => Promise<{success: number, failed: number, results: {id: string, success: boolean, error?: string}[]}>;
  publishSelectedCreativeDrafts: (creativeIds: string[]) => Promise<{success: number, failed: number, results: {id: string, success: boolean, error?: string}[], notes?: string[]}>;
  
  connectionStatus: 'Connected' | 'Disconnected' | 'Connecting';
  isAuthenticated: boolean;
  accessToken: string | null;
  profileId: string | null;
  accountId: string | null;
  accounts: CmAccount[];
  switchAccount: (profileId: string) => void;
  user: UserProfile | null;
  login: (customClientId?: string) => void;
  loginWithToken: (token: string) => Promise<{success: boolean, error?: string}>;
  enterDemoMode: () => void;
  logout: () => void;
  fetchAdvertisers: () => Promise<void>;
  fetchCampaigns: (advertiserId: string) => Promise<void>;
  fetchPlacements: (campaignId: string) => Promise<void>;
  fetchAds: (campaignId: string, placementId?: string) => Promise<Ad[]>;
  fetchCreatives: () => Promise<void>;
  fetchAllCreatives: () => Promise<void>;
  fetchCreativesByIds: (ids: string[]) => Promise<Creative[]>;
  fetchSites: () => Promise<void>;
  fetchLandingPages: (advertiserId: string) => Promise<void>;
  createCampaign: (campaign: Partial<Campaign>) => Promise<{success: boolean, id?: string, error?: string}>;
  updateCampaignStatus: (campaignId: string, status: Status) => Promise<{success: boolean, error?: string}>;
  pushCampaigns: (campaignIds: string[]) => Promise<{success: number, failed: number, error?: string}>;
  isCampaignsLoading: boolean;
  pushPlacements: (placementIds: string[]) => Promise<{success: number, failed: number, error?: string, createdItems: {id: string, cmId: string, name: string}[]}>;
  uploadCreative: (file: File, name: string, type: string, sizeStr?: string) => Promise<{success: boolean, id?: string, error?: string}>;
  updateCreativeStatus: (creativeIds: string[], active: boolean) => Promise<{success: number, failed: number, error?: string}>;
  copyCreative: (creativeId: string, destinationAdvertiserId: string) => Promise<{success: boolean, id?: string, error?: string}>;
  assignCreativeToPlacement: (creativeId: string, placementId: string, campaignId: string) => Promise<{success: boolean, id?: string, error?: string}>;
  createAd: (params: { campaignId: string; placementId: string; name: string; creativeId?: string; creativeIds?: string[] }) => Promise<{success: boolean, id?: string, error?: string}>;
  fetchPlacementGroups: (campaignId: string) => Promise<PlacementGroupSummary[]>;
  createPlacementPackage: (params: CreatePlacementPackageParams) => Promise<CreatePlacementPackageResult>;
  assignCreativeToAd: (creativeId: string, adId: string, campaignId?: string, mode?: 'add' | 'replace') => Promise<{success: boolean, id?: string, error?: string}>;
  associateCreativeWithCampaign: (creativeId: string, campaignId: string) => Promise<{success: boolean, error?: string}>;
  unassignCreativeFromAd: (creativeId: string, adId: string, campaignId?: string, refreshAds?: boolean) => Promise<{success: boolean, error?: string}>;
  /**
   * Removes several creatives from one Ad with a single GET + PATCH. With `scopePlacementIds`,
   * placements of the Ad outside that set are never affected (see UnassignResult).
   */
  unassignCreativesFromAd: (creativeIds: string[], adId: string, campaignId?: string, refreshAds?: boolean, scopePlacementIds?: Set<string>) => Promise<UnassignResult>;
  isAdsLoading: boolean;
}

export interface PlacementGroupSummary {
  id: string;
  name: string;
  siteId: string;
  placementGroupType: string;
  childPlacementIds: string[];
}

export type PackagePricingType =
  | 'PRICING_TYPE_CPM'
  | 'PRICING_TYPE_CPC'
  | 'PRICING_TYPE_CPA'
  | 'PRICING_TYPE_FLAT_RATE_IMPRESSIONS'
  | 'PRICING_TYPE_FLAT_RATE_CLICKS'
  | 'PRICING_TYPE_CPM_ACTIVEVIEW';

export type PackageCapCostOption = 'CAP_COST_NONE' | 'CAP_COST_MONTHLY' | 'CAP_COST_CUMULATIVE';

export interface PackageFlight {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  units: number;
  rate: number;      // in account currency (converted to nanos for the API)
}

export interface CreatePlacementPackageParams {
  campaignId: string;
  siteId: string;
  name: string;
  testingStartDate?: string;
  startDate: string;
  endDate: string;
  pricingType: PackagePricingType;
  capCostOption: PackageCapCostOption;
  automaticFlighting: boolean;
  flights: PackageFlight[];
  placementIds: string[];
}

export interface CreatePlacementPackageResult {
  success: boolean;
  id?: string;
  error?: string;
  assignedPlacementIds: string[];
  failedPlacements: { id: string; error: string }[];
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const CM360_SCOPES = "https://www.googleapis.com/auth/dfareporting https://www.googleapis.com/auth/dfatrafficking openid https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email";

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const getLocalStorageItem = (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const getStoredUser = (): UserProfile | null => {
    const saved = getLocalStorageItem('cm360_user');
    if (!saved) return null;
    try {
      return JSON.parse(saved);
    } catch {
      try {
        localStorage.removeItem('cm360_user');
      } catch {
        // ignore storage cleanup errors
      }
      return null;
    }
  };

  const getStoredAccounts = (): CmAccount[] => {
    const saved = getLocalStorageItem('cm360_accounts');
    if (!saved) return [];
    try {
      return JSON.parse(saved);
    } catch {
      try {
        localStorage.removeItem('cm360_accounts');
      } catch {
        // ignore storage cleanup errors
      }
      return [];
    }
  };

  const [advertisers, setAdvertisers] = useState<Advertiser[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignsDrafts, setCampaignsDrafts] = useState<{ [id: string]: Partial<Campaign> & { isDraft?: boolean } }>({});
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [placementsDrafts, setPlacementsDrafts] = useState<{ [id: string]: Placement }>({});
  const [ads, setAds] = useState<Ad[]>([]);
  const [adsDrafts, setAdsDrafts] = useState<{ [id: string]: Partial<Ad> & { isDraft?: boolean } }>({});
  const [creatives, setCreatives] = useState<Creative[]>([]);
  const [creativesDrafts, setCreativesDrafts] = useState<{ [id: string]: Partial<Creative> & { isDraft?: boolean } }>({});
  const [sites, setSites] = useState<Site[]>([]);
  const [landingPages, setLandingPages] = useState<{ id: string, name: string, url: string }[]>([]);
  
  const [selectedAdvertiser, setSelectedAdvertiser] = useState<Advertiser | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [selectedAd, setSelectedAd] = useState<Ad | null>(null);
  const [currentView, setCurrentView] = useState<ViewType>('Placements');
  const [isGlobalSearchActive, setIsGlobalSearchActive] = useState<boolean>(false);
  const [guideTarget, setGuideTarget] = useState<{ id: string; anchor?: string } | null>(null);
  const openGuide = (id?: string, anchor?: string) => {
    setGuideTarget(id ? { id, anchor } : null);
    setCurrentView('Guia');
  };
  const [isCampaignsLoading, setIsCampaignsLoading] = useState<boolean>(false);
  const [isAdsLoading, setIsAdsLoading] = useState<boolean>(false);
  const [connectionStatus, setConnectionStatus] = useState<'Connected' | 'Disconnected' | 'Connecting'>('Disconnected');
  
  const [accessToken, setAccessToken] = useState<string | null>(getLocalStorageItem('cm360_token'));
  const [profileId, setProfileId] = useState<string | null>(getLocalStorageItem('cm360_profile_id'));
  const [accountId, setAccountId] = useState<string | null>(getLocalStorageItem('cm360_account_id'));
  const [accounts, setAccounts] = useState<CmAccount[]>(() => getStoredAccounts());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(!!getLocalStorageItem('cm360_token'));
  const [user, setUser] = useState<UserProfile | null>(() => getStoredUser());

  const [tokenClient, setTokenClient] = useState<any>(null);

  const initGsi = (clientId: string) => {
    if (typeof window !== 'undefined' && (window as any).google?.accounts?.oauth2) {
      try {
        const client = (window as any).google.accounts.oauth2.initTokenClient({
          client_id: clientId || DEFAULT_CLIENT_ID,
          scope: CM360_SCOPES,
          callback: async (response: any) => {
            if (response.error) {
              console.error("GSI Error Callback:", response);
              setConnectionStatus('Disconnected');
              return;
            }
            const result = await handleAuthSuccess(response.access_token);
            if (!result.success) {
               // El error se maneja dentro de handleAuthSuccess y se muestra en la UI vía eventos o estado si fuera necesario
               console.error("Auth flow failed:", result.error);
            }
          },
        });
        setTokenClient(client);
        return client;
      } catch (e) {
        console.error("Failed to init GSI client", e);
        return null;
      }
    }
    return null;
  };

  useEffect(() => {
    const checkGsi = () => {
      const customId = localStorage.getItem('cm360_custom_client_id');
      if ((window as any).google?.accounts?.oauth2) {
        initGsi(customId || DEFAULT_CLIENT_ID);
      } else {
        setTimeout(checkGsi, 500);
      }
    };
    checkGsi();
  }, []);

  // Long-lived session (api/_auth.ts): null = not known yet, false = server not configured
  // (then the app keeps the old 1-hour GIS token login).
  const [serverSession, setServerSession] = useState<boolean | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(() => readSessionToken()?.expiresAt ?? null);

  /** Swaps in a renewed access token without touching the chosen profile or the loaded data. */
  const applySessionToken = (session: SessionToken) => {
    setAccessToken(session.token);
    setSessionExpiresAt(session.expiresAt);
    try {
      localStorage.setItem('cm360_token', session.token);
    } catch {
      // ignore storage errors
    }
  };

  /** New access token from the session cookie. True when the app has a usable token again. */
  const renewSession = async (): Promise<boolean> => {
    const result = await refreshSession();
    if (result.ok) {
      setServerSession(true);
      if (isAuthenticatedRef.current) applySessionToken(result.session);
      else await handleAuthSuccess(result.session.token);
      return true;
    }
    if (result.reason === 'not_configured') setServerSession(false);
    else if (result.reason === 'no_session') setServerSession(true);
    return false;
  };

  const isAuthenticatedRef = React.useRef(isAuthenticated);
  isAuthenticatedRef.current = isAuthenticated;

  useEffect(() => {
    (async () => {
      // A token still valid for a while is used as is; otherwise (or with no login at all)
      // the session cookie gives a new one, so the user does not see the login screen.
      const stored = readSessionToken();
      if (stored && stored.expiresAt - Date.now() > REFRESH_MARGIN_MS) {
        setServerSession(true);
      } else if (await renewSession()) {
        return;
      }
      // Sesiones guardadas antes de que existiera el soporte multi-cuenta no tienen
      // 'accounts' en localStorage; lo recuperamos al arrancar sin forzar un nuevo login.
      const token = getLocalStorageItem('cm360_token');
      if (token && getStoredAccounts().length === 0) syncAccounts(token);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Renew the access token a few minutes before it expires, and right away when the tab comes
  // back after the computer slept past that moment (timers do not run while it sleeps).
  useEffect(() => {
    if (!sessionExpiresAt || !isAuthenticated) return;
    const renewIfDue = () => {
      if (sessionExpiresAt - Date.now() <= REFRESH_MARGIN_MS) renewSession();
    };
    const timer = window.setTimeout(renewIfDue, Math.max(0, sessionExpiresAt - Date.now() - REFRESH_MARGIN_MS));
    const onVisible = () => { if (document.visibilityState === 'visible') renewIfDue(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', renewIfDue);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', renewIfDue);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionExpiresAt, isAuthenticated]);

  const handleAuthSuccess = async (token: string): Promise<{success: boolean, error?: string}> => {
    setConnectionStatus('Connecting');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 segundos de timeout

    try {
      console.log("🔍 Iniciando validación de token...");
      
      // 1. Validar usuario (UserInfo)
      console.log("👤 Verificando identidad del usuario...");
      const userInfoRes = await fetch('/api/google/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal
      });
      
      if (!userInfoRes.ok) {
        const errData = await userInfoRes.json().catch(() => ({}));
        console.error("❌ Error en UserInfo:", userInfoRes.status, errData);
        throw new Error(`Error de Identidad (${userInfoRes.status}): El token no tiene permisos para leer tu perfil de Google. Revisa los Scopes.`);
      }
      const userData = await userInfoRes.json();
      console.log("✅ Usuario identificado:", userData.email);

      // 2. Buscar Perfiles en CM360
      console.log("📊 Buscando perfiles de CM360...");
      const profilesRes = await fetch('/api/cm360/userprofiles', {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal
      });
      
      const profilesData = await profilesRes.json();
      
      if (!profilesRes.ok) {
        console.error("❌ Error en UserProfiles:", profilesRes.status, profilesData);
        if (profilesRes.status === 403) {
          const apiMessage = profilesData?.error?.message || profilesData?.error?.errors?.[0]?.message || '';
          const reason = profilesData?.error?.errors?.[0]?.reason || '';
          throw new Error(
            `ERROR 403: Acceso denegado a CM360. ${apiMessage ? `Detalle: ${apiMessage}. ` : ''}` +
            `Verifica: (1) API CM360 habilitada en el MISMO proyecto del OAuth Client ID, ` +
            `(2) usuario con perfil/permisos en CM360, (3) scopes dfareporting/dfatrafficking concedidos.${reason ? ` [reason: ${reason}]` : ''}`
          );
        }
        if (profilesRes.status === 401) {
          throw new Error("ERROR 401: El token ha expirado o es inválido.");
        }
        throw new Error(`API Error: ${profilesData.error?.message || 'Error desconocido al conectar con CM360'}`);
      }
      
      if (profilesData.items && profilesData.items.length > 0) {
        console.log(`✅ ${profilesData.items.length} perfil(es) de CM360 encontrado(s):`, profilesData.items.map((it: any) => it.accountName || it.accountId));
        const cmAccounts: CmAccount[] = profilesData.items.map((it: any) => ({
          profileId: it.profileId,
          accountId: it.accountId,
          accountName: it.accountName || it.accountId,
        }));
        const pid = cmAccounts[0].profileId;
        const accId = cmAccounts[0].accountId;
        const userProfile = {
          name: userData.name || "User",
          email: userData.email || "No email",
          picture: userData.picture || `https://api.dicebear.com/7.x/initials/svg?seed=${userData.name}`
        };

        setAccessToken(token);
        setProfileId(pid);
        setAccountId(accId);
        setAccounts(cmAccounts);
        setUser(userProfile);
        setIsAuthenticated(true);
        setConnectionStatus('Connected');

        localStorage.setItem('cm360_token', token);
        localStorage.setItem('cm360_profile_id', pid);
        localStorage.setItem('cm360_account_id', accId);
        localStorage.setItem('cm360_accounts', JSON.stringify(cmAccounts));
        localStorage.setItem('cm360_user', JSON.stringify(userProfile));

        fetchAdvertisersInternal(token, pid);
        return { success: true };
      } else {
        console.warn("⚠️ No se encontraron perfiles de CM360 para este usuario.");
        throw new Error("SIN PERFIL: Tu cuenta de Google no está asociada a ningún perfil de Campaign Manager 360.");
      }
    } catch (error: any) {
      clearTimeout(timeoutId);
      const isTimeout = error.name === 'AbortError';
      const isFetchError = error?.message === 'Failed to fetch';
      const message = isTimeout
        ? "TIEMPO AGOTADO: Google no responde. Revisa tu conexión a internet o intenta de nuevo."
        : isFetchError
          ? "ERROR DE RED: No se pudo contactar con el proxy/API. Verifica que la app corra en http://localhost:3000 y reintenta."
          : error.message;
        
      console.error("🚨 Fallo en la autenticación:", message);
      setConnectionStatus('Disconnected');
      window.dispatchEvent(new CustomEvent('cm360_auth_error', { detail: message }));
      return { success: false, error: message };
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const syncAccounts = async (token: string) => {
    try {
      const res = await fetch('/api/cm360/userprofiles', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) {
        // El access token guardado ha caducado: primero se renueva con la sesión larga; solo si
        // no la hay se cierra sesión para que el usuario vuelva a entrar.
        const renewed = await refreshSession();
        if (renewed.ok) {
          applySessionToken(renewed.session);
          return syncAccounts(renewed.session.token);
        }
        console.warn("⚠️ Token caducado al sincronizar cuentas CM360. Cerrando sesión.");
        logout();
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      if (data.items && data.items.length > 0) {
        console.log(`✅ ${data.items.length} perfil(es) de CM360 sincronizado(s):`, data.items.map((it: any) => it.accountName || it.accountId));
        const cmAccounts: CmAccount[] = data.items.map((it: any) => ({
          profileId: it.profileId,
          accountId: it.accountId,
          accountName: it.accountName || it.accountId,
        }));
        setAccounts(cmAccounts);
        localStorage.setItem('cm360_accounts', JSON.stringify(cmAccounts));
      }
    } catch (e) {
      console.error("Sync accounts error:", e);
    }
  };

  const fetchAdvertisersInternal = async (token: string, pid: string) => {
    try {
      console.log("📡 Cargando anunciantes...");
      const res = await fetch(`/api/cm360/userprofiles/${pid}/advertisers?maxResults=100`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.advertisers) {
        setAdvertisers(data.advertisers.map((a: any) => ({ id: a.id, name: a.name })));
        console.log(`✅ ${data.advertisers.length} anunciantes cargados.`);
      }
    } catch (e) {
      console.error("Fetch advertisers error:", e);
    }
  };

  const fetchCampaignsInternal = async (token: string, pid: string, advertiserId: string) => {
    try {
      setIsCampaignsLoading(true);
      console.log(`📡 Cargando campañas para el anunciante ${advertiserId}...`);
      const res = await fetch(`/api/cm360/userprofiles/${pid}/campaigns?advertiserIds=${advertiserId}&maxResults=100&archived=false`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.campaigns) {
        const mappedCampaigns: Campaign[] = data.campaigns.map((c: any) => ({
          id: c.id,
          advertiserId: c.advertiserId,
          name: c.name,
          status: 'Active', // CM360 doesn't have a simple status string like this in the base object usually
          startDate: c.startDate,
          endDate: c.endDate,
          budget: 0,
          objective: '',
          updatedAt: new Date().toISOString()
        }));
        setCampaigns(mappedCampaigns);
        setCampaignsDrafts({});
        console.log(`✅ ${mappedCampaigns.length} campañas cargadas.`);
      } else {
        setCampaigns([]);
        setCampaignsDrafts({});
        console.log("ℹ️ No se encontraron campañas activas para este anunciante.");
      }
    } catch (e) {
      console.error("Fetch campaigns error:", e);
    } finally {
      setIsCampaignsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && accessToken && profileId && selectedAdvertiser) {
      fetchCampaignsInternal(accessToken, profileId, selectedAdvertiser.id);
      fetchCreativesInternal(accessToken, profileId, selectedAdvertiser.id);
      fetchSitesInternal(accessToken, profileId);
    }
    if (isAuthenticated && accessToken && profileId && selectedCampaign) {
      fetchPlacements(selectedCampaign.id);
      fetchAds(selectedCampaign.id);
    } else {
      setPlacements([]);
      setPlacementsDrafts({});
      setAds([]);
      setAdsDrafts({});
      setSelectedAd(null);
    }
  }, [selectedAdvertiser, selectedCampaign, isAuthenticated, accessToken, profileId]);

  const fetchAdvertisers = async () => {
    if (accessToken && profileId) await fetchAdvertisersInternal(accessToken, profileId);
  };

  const fetchCampaigns = async (advertiserId: string) => {
    if (accessToken && profileId) await fetchCampaignsInternal(accessToken, profileId, advertiserId);
  };

  const fetchPlacements = async (campaignId: string) => {
    if (!accessToken || !profileId || !campaignId) return;
    try {
      console.log(`📡 Cargando placements para la campaña ${campaignId}...`);
      const allPlacements: any[] = [];
      let pageToken: string | undefined;

      while (true) {
        const params = new URLSearchParams({
          campaignIds: String(campaignId),
          maxResults: '100',
        });
        if (pageToken) params.set('pageToken', pageToken);

        const res = await fetch(`/api/cm360/userprofiles/${profileId}/placements?${params.toString()}`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `Error ${res.status}: ${res.statusText}`);
        }

        const data = await res.json();
        if (Array.isArray(data.placements)) {
          allPlacements.push(...data.placements);
        }

        if (!data.nextPageToken) break;
        pageToken = data.nextPageToken;
      }

      if (allPlacements.length > 0) {
        const fetchedPlacements: Placement[] = allPlacements.map((p: any) => ({
          id: p.id,
          cmId: p.id,
          name: p.name,
          campaignId: p.campaignId,
          siteId: p.siteId,
          size: p.size ? `${p.size.width}x${p.size.height}` : 'N/A',
          pricingType: p.pricingType || 'N/A',
          compatibility: p.compatibility || 'N/A',
          status: p.status || 'N/A',
          createdAt: p.createInfo?.time || 'N/A',
          updatedAt: p.lastModifiedInfo?.time || 'N/A',
          externalUrl: p.tagFormats?.[0]?.url || '',
          isDraft: false,
          originalData: { ...p }
        }));
        setPlacements((prev) => [...prev.filter((placement) => placement.campaignId !== campaignId), ...fetchedPlacements]);
        setPlacementsDrafts({}); // Clear drafts on new fetch
        console.log(`✅ ${fetchedPlacements.length} placements cargados.`);
      } else {
        setPlacements((prev) => prev.filter((placement) => placement.campaignId !== campaignId));
        setPlacementsDrafts({});
      }
    } catch (e) {
      console.error("Fetch placements error:", e);
    }
  };

  const mapCreativeFromApi = (c: any, advertiserId: string): Creative => {
    const sizeStr = c.size ? `${c.size.width}x${c.size.height}` : '300x250';
    const [width, height] = sizeStr.includes('x') ? sizeStr.split('x').map(Number) : [300, 250];
    const firstClickTag = Array.isArray(c.clickTags) && c.clickTags.length > 0 ? c.clickTags[0] : null;
    const landingPageId = c.defaultLandingPageId || c.landingPageId || firstClickTag?.clickThroughUrl?.landingPageId || undefined;
    const landingPageUrl = firstClickTag?.clickThroughUrl?.computedClickThroughUrl || firstClickTag?.clickThroughUrl?.customClickThroughUrl || firstClickTag?.clickThroughUrl?.defaultLandingPage || undefined;

    const simulatedThumb = `https://picsum.photos/seed/${c.id}/${width || 300}/${height || 250}`;

    // Construcción de la URL basada en la estructura real de CM360 observada en la imagen
    // Si hay una campaña seleccionada, usamos el explorer de la campaña.
    // Si no, usamos la vista de anunciante.
    const baseUrl = `https://campaignmanager.google.com/trafficking/#/accounts/${accountId}`;
    const creativePath = selectedCampaign
      ? `/campaigns/${selectedCampaign.id}/explorer/creatives/${c.id}`
      : `/advertisers/${advertiserId}/creatives/${c.id}`;

    return {
      id: c.id,
      name: c.name,
      type: c.type,
      size: sizeStr,
      status: 'Active',
      active: c.active, // Add active status
      thumbnailUrl: simulatedThumb,
      placementIds: [],
      externalUrl: `${baseUrl}${creativePath}`,
      landingPageId,
      landingPageUrl,
    };
  };

  const fetchCreativesInternal = async (token: string, pid: string, advertiserId: string) => {
    try {
      console.log(`📡 Cargando creatividades para el anunciante ${advertiserId}...`);
      const res = await fetch(`/api/cm360/userprofiles/${pid}/creatives?advertiserId=${advertiserId}&maxResults=100&archived=false`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.creatives) {
        const mappedCreatives: Creative[] = data.creatives.map((c: any) => mapCreativeFromApi(c, advertiserId));
        setCreatives(mappedCreatives);
        setCreativesDrafts({});
        console.log(`✅ ${mappedCreatives.length} creatividades cargadas.`);
      } else {
        setCreatives([]);
        setCreativesDrafts({});
        console.log("ℹ️ No se encontraron creatividades para este anunciante.");
      }
    } catch (e) {
      console.error("Fetch creatives error:", e);
    }
  };

  const fetchCreatives = async () => {
    if (accessToken && profileId && selectedAdvertiser) {
      await fetchCreativesInternal(accessToken, profileId, selectedAdvertiser.id);
    }
  };

  // Fetches a specific set of creatives by id (resolved from Ad.creativeIds) and merges
  // the returned records into `creatives`. Use the canonical get endpoint so the IDs from
  // an Ad assignment cannot be lost to list filters or advertiser pagination.
  const fetchCreativesByIds = async (ids: string[]): Promise<Creative[]> => {
    if (!accessToken || !profileId || !selectedAdvertiser || ids.length === 0) return [];

    const uniqueIds = Array.from(new Set(ids));
    const CONCURRENCY = 10;
    const fetched: Creative[] = [];

    for (let i = 0; i < uniqueIds.length; i += CONCURRENCY) {
      const batch = uniqueIds.slice(i, i + CONCURRENCY);
      const results = await Promise.all(batch.map(async (id) => {
        try {
          const res = await fetch(`/api/cm360/userprofiles/${profileId}/creatives/${encodeURIComponent(id)}`, {
            headers: { Authorization: `Bearer ${accessToken}` }
          });
          const data = await res.json().catch(() => ({}));
          const rawCreative = data?.creative || data;
          if (!res.ok || !rawCreative?.id || String(rawCreative.id) !== String(id)) {
            console.error(`Fetch creative ${id} by id failed:`, data);
            return null;
          }
          return mapCreativeFromApi(rawCreative, selectedAdvertiser.id);
        } catch (e) {
          console.error(`Fetch creative ${id} by id error:`, e);
          return null;
        }
      }));
      fetched.push(...results.filter((creative): creative is Creative => !!creative));
    }

    if (fetched.length > 0) {
      setCreatives((prev) => {
        const byId = new Map(prev.map((c) => [c.id, c]));
        fetched.forEach((c) => byId.set(c.id, c));
        return Array.from(byId.values());
      });
    }

    return fetched;
  };

  const fetchAllCreatives = async () => {
    if (!accessToken || !profileId || advertisers.length === 0) return;
    try {
      console.log("📡 Cargando creatividades de TODOS los anunciantes (limitado a los 5 primeros)...");
      const allCreatives: Creative[] = [];
      const limit = Math.min(advertisers.length, 5);
      
      for (let i = 0; i < limit; i++) {
        const adv = advertisers[i];
        const res = await fetch(`/api/cm360/userprofiles/${profileId}/creatives?advertiserId=${adv.id}&maxResults=20&archived=false`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        const data = await res.json();
        if (data.creatives) {
          const mapped = data.creatives.map((c: any) => {
            const sizeStr = c.size ? `${c.size.width}x${c.size.height}` : '300x250';
            const [width, height] = sizeStr.includes('x') ? sizeStr.split('x').map(Number) : [300, 250];
            const simulatedThumb = `https://picsum.photos/seed/${c.id}/${width || 300}/${height || 250}`;
            return {
              id: c.id,
              name: `[${adv.name}] ${c.name}`,
              type: c.type,
              size: sizeStr,
              status: 'Active',
              thumbnailUrl: simulatedThumb,
              placementIds: [],
              externalUrl: `https://campaignmanager.google.com/trafficking/#/accounts/${accountId}/advertisers/${adv.id}/creatives/${c.id}`
            };
          });
          allCreatives.push(...mapped);
        }
      }
      setCreatives(allCreatives);
      setCreativesDrafts({});
      console.log(`✅ ${allCreatives.length} creatividades cargadas globalmente.`);
    } catch (e) {
      console.error("Fetch all creatives error:", e);
    }
  };

  const fetchSitesInternal = async (token: string, pid: string) => {
    try {
      console.log("📡 Cargando sitios...");
      const allSites: any[] = [];
      let pageToken: string | undefined;

      while (true) {
        const params = new URLSearchParams({ maxResults: '100' });
        if (pageToken) params.set('pageToken', pageToken);

        const res = await fetch(`/api/cm360/userprofiles/${pid}/sites?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `Error ${res.status}: ${res.statusText}`);
        }

        const data = await res.json();
        if (Array.isArray(data.sites)) {
          allSites.push(...data.sites);
        }

        if (!data.nextPageToken) break;
        pageToken = data.nextPageToken;
      }

      if (allSites.length > 0) {
        setSites(allSites.map((s: any) => ({ id: s.id, name: s.name, url: s.keyName })));
      } else {
        setSites([]);
      }
      console.log(`✅ ${allSites.length} sitios cargados.`);
    } catch (e) {
      console.error("Fetch sites error:", e);
    }
  };

  const fetchSites = async () => {
    if (accessToken && profileId) await fetchSitesInternal(accessToken, profileId);
  };

  const fetchLandingPages = async (advertiserId: string) => {
    if (!accessToken || !profileId) return;
    try {
      console.log(`📡 Cargando landing pages para el anunciante ${advertiserId}...`);
      const res = await fetch(`/api/cm360/userprofiles/${profileId}/advertiserLandingPages?advertiserIds=${advertiserId}&maxResults=100`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      const data = await res.json();
      if (data.landingPages) {
        setLandingPages(data.landingPages.map((lp: any) => ({ id: lp.id, name: lp.name, url: lp.url })));
        console.log(`✅ ${data.landingPages.length} landing pages cargadas.`);
      } else {
        setLandingPages([]);
      }
    } catch (e) {
      console.error("Fetch landing pages error:", e);
    }
  };

  const createCampaign = async (campaignData: Partial<Campaign>) => {
    if (!accessToken || !profileId || !selectedAdvertiser) return { success: false, error: 'No connection' };
    try {
      let landingPageId = campaignData.landingPageId;

      if (!landingPageId && campaignData.landingPageUrl) {
        const landingPagePayload = {
          advertiserId: selectedAdvertiser.id,
          name: `LP_${campaignData.name || 'Campaign'}_${Date.now()}`,
          url: campaignData.landingPageUrl,
        };

        const lpRes = await fetch(`/api/cm360/userprofiles/${profileId}/advertiserLandingPages`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(landingPagePayload)
        });

        const lpData = await lpRes.json().catch(() => ({}));
        if (!lpRes.ok || !lpData?.id) {
          return { success: false, error: lpData?.error?.message || 'Could not create landing page for campaign.' };
        }

        landingPageId = lpData.id;
      }

      if (!landingPageId) {
        return { success: false, error: 'Campaign requires at least one landing page. Select or create one before saving.' };
      }

      const body: any = {
        advertiserId: selectedAdvertiser.id,
        name: campaignData.name,
        startDate: campaignData.startDate,
        endDate: campaignData.endDate,
        defaultLandingPageId: landingPageId,
      };

      // EU Political Ads Declaration
      if (campaignData.isEuPolitical !== undefined) {
        body.declarations = {
          euPoliticalAds: campaignData.isEuPolitical
        };
      }

      const res = await fetch(`/api/cm360/userprofiles/${profileId}/campaigns`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      
      if (res.ok) {
        const data = await res.json();
        await fetchCampaignsInternal(accessToken, profileId, selectedAdvertiser.id);
        return { success: true, id: data.id };
      }
      
      const data = await res.json().catch(() => ({}));
      console.error("Create campaign API error:", data);
      return { success: false, error: data.error?.message || `API Error ${res.status}: ${res.statusText}` };
    } catch (e: any) {
      console.error("Create campaign network error:", e);
      return { success: false, error: e.message || 'Network error' };
    }
  };

  const updateCampaignStatus = async (campaignId: string, status: Status) => {
    // 1. Handle Demo Mode
    if (isAuthenticated && !accessToken) {
      console.log("🛠️ [Demo Mode] Simulating status update to:", status);
      setCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, status } : c));
      return { success: true };
    }

    if (!accessToken || !profileId) return { success: false, error: 'No connection' };

    try {
      console.log(`📡 Attempting to update campaign ${campaignId} to ${status} via Proxy...`);
      
      // We use the local proxy to avoid CORS issues.
      // The proxy forwards the request to Google.
      const res = await fetch(`/api/cm360/userprofiles/${profileId}/campaigns?id=${encodeURIComponent(campaignId)}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: campaignId,
          archived: status === 'Paused' || status === 'Completed'
        })
      });

      if (res.ok) {
        setCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, status } : c));
        return { success: true };
      }
      
      const data = await res.json().catch(() => ({}));
      console.error("❌ CM360 API Error via Proxy:", data);
      return { success: false, error: data.error?.message || `Error ${res.status}: ${res.statusText}` };
    } catch (e: any) {
      console.error("🚨 Proxy Connection Error:", e);
      return { 
        success: false, 
        error: "Error de Servidor: No se pudo contactar con el proxy local. Intenta recargar la página." 
      };
    }
  };

  const updateCampaignDraft = (campaignId: string, changes: Partial<Campaign>) => {
    setCampaignsDrafts(prev => {
      const base = campaigns.find(c => c.id === campaignId);
      if (!base) return prev;

      return {
        ...prev,
        [campaignId]: {
          ...base,
          ...prev[campaignId],
          ...changes,
          isDraft: true,
        }
      };
    });
  };

  const pushCampaigns = async (campaignIds: string[]) => {
    if (!accessToken || !profileId) return { success: 0, failed: campaignIds.length, error: 'No connection' };

    let successCount = 0;
    let failedCount = 0;
    let lastError = '';

    for (const campaignId of campaignIds) {
      const draft = campaignsDrafts[campaignId];
      const baseCampaign = campaigns.find((c) => c.id === campaignId);
      if (!draft || !baseCampaign) continue;

      try {
        const body: Record<string, any> = { id: campaignId };
        const updateMask: string[] = [];

        if (typeof draft.name === 'string' && draft.name !== baseCampaign.name) {
          body.name = draft.name;
          updateMask.push('name');
        }

        if (typeof draft.startDate === 'string' && draft.startDate !== baseCampaign.startDate) {
          body.startDate = draft.startDate;
          updateMask.push('startDate');
        }

        if (typeof draft.endDate === 'string' && draft.endDate !== baseCampaign.endDate) {
          body.endDate = draft.endDate;
          updateMask.push('endDate');
        }

        const archived = draft.status === 'Paused' || draft.status === 'Completed';
        const baseArchived = baseCampaign.status === 'Paused' || baseCampaign.status === 'Completed';
        if (draft.status && archived !== baseArchived) {
          body.archived = archived;
          updateMask.push('archived');
        }

        if (updateMask.length === 0) {
          successCount++;
          setCampaignsDrafts(prev => {
            const next = { ...prev };
            delete next[campaignId];
            return next;
          });
          continue;
        }

        const attempts: Array<{ url: string; method: 'PATCH' | 'PUT' }> = [
          {
            url: `/api/cm360/userprofiles/${profileId}/campaigns?id=${encodeURIComponent(campaignId)}`,
            method: 'PATCH'
          }
        ];

        let patched = false;
        let patchError = '';

        for (const attempt of attempts) {
          const res = await fetch(attempt.url, {
            method: attempt.method,
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
          });

          if (res.ok) {
            patched = true;
            break;
          }

          const data = await res.json().catch(() => ({}));
          patchError = data?.error?.message || `Error ${res.status}: ${res.statusText}`;
        }

        if (patched) {
          successCount++;
          setCampaigns(prev => prev.map(c => c.id === campaignId ? {
            ...c,
            ...(typeof body.name === 'string' ? { name: body.name } : {}),
            ...(typeof body.startDate === 'string' ? { startDate: body.startDate } : {}),
            ...(typeof body.endDate === 'string' ? { endDate: body.endDate } : {}),
            ...(draft.status ? { status: draft.status } : {}),
          } : c));

          setCampaignsDrafts(prev => {
            const next = { ...prev };
            delete next[campaignId];
            return next;
          });
        } else {
          failedCount++;
          lastError = patchError || 'Campaign patch failed';
        }
      } catch (e: any) {
        failedCount++;
        lastError = e.message || 'Network error';
      }
    }

    if (successCount > 0 && selectedAdvertiser) {
      await fetchCampaigns(selectedAdvertiser.id);
    }

    return { success: successCount, failed: failedCount, error: lastError };
  };

  const pushPlacements = async (placementIds: string[]) => {
    if (!accessToken || !profileId) return { success: 0, failed: placementIds.length, createdItems: [] };
    let successCount = 0;
    let failedCount = 0;
    let lastError = '';
    const createdItems: {id: string, cmId: string, name: string}[] = [];

    const placementsToPush = placements.filter(p => placementIds.includes(p.id));

    const getTagFormatsForCompatibility = (compatibility?: string) => {
      if (compatibility === 'IN_STREAM_VIDEO' || compatibility === 'IN_STREAM_AUDIO') {
        return ['PLACEMENT_TAG_INSTREAM_VIDEO_PREFETCH'];
      }
      return ['PLACEMENT_TAG_STANDARD'];
    };

    for (const p of placementsToPush) {
      try {
        const res = await fetch(`/api/cm360/userprofiles/${profileId}/placements`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            campaignId: p.campaignId,
            name: p.name,
            siteId: p.siteId,
            compatibility: p.compatibility,
            size: {
              width: p.size.includes('x') ? p.size.split('x')[0] : (p.type === 'Video' ? '640' : '300'),
              height: p.size.includes('x') ? p.size.split('x')[1] : (p.type === 'Video' ? '480' : '250')
            },
            tagFormats: getTagFormatsForCompatibility(p.compatibility),
            paymentSource: 'PLACEMENT_AGENCY_PAID',
            pricingSchedule: {
              pricingType: 'PRICING_TYPE_CPM',
              startDate: p.startDate,
              endDate: p.endDate
            }
          })
        });
        
        const data = await res.json();
        
        if (res.ok) {
          successCount++;
          createdItems.push({ id: p.id, cmId: data.id, name: p.name });
          
          const baseUrl = `https://campaignmanager.google.com/trafficking/#/accounts/${accountId}`;
          const placementPath = `/campaigns/${p.campaignId}/explorer/placements/${data.id}`;
          const externalUrl = `${baseUrl}${placementPath}`;

          setPlacements(prev => prev.map(item => item.id === p.id ? { 
            ...item, 
            status: 'Active',
            externalUrl: externalUrl
          } : item));
        } else {
          failedCount++;
          lastError = data.error?.message || `Error ${res.status}`;
          console.error("Placement push failed:", data);
        }
      } catch (e: any) {
        failedCount++;
        lastError = e.message;
      }
    }
    return { success: successCount, failed: failedCount, error: lastError, createdItems };
  };

  const uploadCreative = async (file: File, name: string, format: string, sizeStr?: string) => {
    if (!accessToken || !profileId || !selectedAdvertiser) return { success: false, error: 'No connection' };

    const parseApiError = async (res: Response, fallback: string) => {
      try {
        const data = await res.json();
        return data?.error?.message || fallback;
      } catch {
        return `${fallback} (${res.status}: ${res.statusText})`;
      }
    };

    const normalizeFormat = (input: string) => {
      const lower = (input || '').toLowerCase();
      if (lower.includes('video')) return 'Video';
      if (lower.includes('rich')) return 'Rich Media';
      if (lower.includes('tracking')) return 'Tracking';
      if (lower.includes('mobile')) return 'Mobile Display';
      return 'Display';
    };

    const getImageDimensions = async (imageFile: File): Promise<{ width: number; height: number } | null> => {
      return new Promise((resolve) => {
        try {
          const objectUrl = URL.createObjectURL(imageFile);
          const img = new Image();
          img.onload = () => {
            const width = img.naturalWidth || img.width;
            const height = img.naturalHeight || img.height;
            URL.revokeObjectURL(objectUrl);
            resolve(width > 0 && height > 0 ? { width, height } : null);
          };
          img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(null);
          };
          img.src = objectUrl;
        } catch {
          resolve(null);
        }
      });
    };

    try {
      const fileName = file.name.toLowerCase();
      const normalizedFormat = normalizeFormat(format);
      const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(fileName);
      const isVideo = file.type.startsWith('video/') || /\.(mp4|mov|webm|avi|m4v)$/i.test(fileName);
      const isZip = file.type === 'application/zip' || fileName.endsWith('.zip');

      let assetType = 'HTML';
      if (isVideo) assetType = 'VIDEO';
      else if (isZip) assetType = 'HTML';
      else if (isImage) assetType = 'HTML_IMAGE';

      let width = isVideo ? 0 : 300;
      let height = isVideo ? 0 : 250;

      if (sizeStr) {
        const sizeMatches = sizeStr.match(/(\d+)\s*[x×]\s*(\d+)/i);
        if (sizeMatches) {
          width = parseInt(sizeMatches[1], 10);
          height = parseInt(sizeMatches[2], 10);
        }
      }

      if (!sizeStr && isImage) {
        const dimensions = await getImageDimensions(file);
        if (dimensions) {
          width = dimensions.width;
          height = dimensions.height;
        }
      }

      const metadata = {
        assetIdentifier: {
          type: assetType,
          name: file.name,
        },
      };

      const formData = new FormData();
      formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      formData.append('file', file);

      const assetRes = await fetch(`/api/cm360-upload/upload/dfareporting/v5/userprofiles/${profileId}/creativeAssets/${selectedAdvertiser.id}/creativeAssets?uploadType=multipart`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData,
      });

      if (!assetRes.ok) {
        const uploadError = await parseApiError(assetRes, 'Asset upload failed');
        return { success: false, error: uploadError };
      }

      const assetData = await assetRes.json();
      const confirmedAssetIdentifier = assetData.assetIdentifier || metadata.assetIdentifier;

      let creativeType = 'DISPLAY';
      if (normalizedFormat === 'Video') creativeType = 'INSTREAM_VIDEO';
      else if (normalizedFormat === 'Rich Media') creativeType = 'RICH_MEDIA_DISPLAY_BANNER';
      else if (normalizedFormat === 'Tracking') creativeType = 'TRACKING_TEXT';

      let assetRole = 'PRIMARY';
      if (creativeType === 'INSTREAM_VIDEO') {
        assetRole = confirmedAssetIdentifier.type === 'VIDEO' ? 'PARENT_VIDEO' : 'PRIMARY';
      }

      const creativeRes = await fetch(`/api/cm360/userprofiles/${profileId}/creatives`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          advertiserId: selectedAdvertiser.id,
          name,
          type: creativeType,
          size: { width, height },
          active: true,
          creativeAssets: [
            {
              assetIdentifier: {
                type: confirmedAssetIdentifier.type,
                name: confirmedAssetIdentifier.name,
              },
              role: assetRole,
              size: { width, height },
            },
          ],
        }),
      });

      const creativeData = await creativeRes.json().catch(() => ({}));
      if (creativeRes.ok) {
        await fetchCreativesInternal(accessToken, profileId, selectedAdvertiser.id);
        return { success: true, id: creativeData.id };
      }

      const apiErrorMessage = creativeData.error?.message || `Creative creation failed (${creativeRes.status})`;
      return {
        success: false,
        error: `${apiErrorMessage} [Type: ${creativeType}, Asset: ${confirmedAssetIdentifier.type}, Role: ${assetRole}]`,
      };
    } catch (e: any) {
      console.error('Upload creative error:', e);
      return { success: false, error: e.message || 'Network error' };
    }
  };

  const fetchAds = async (campaignId: string, placementId?: string): Promise<Ad[]> => {
    if (!accessToken || !profileId || !campaignId) return [];
    try {
      setIsAdsLoading(true);
      const rawAds: any[] = [];
      let pageToken = '';
      do {
        const params = new URLSearchParams({ campaignIds: campaignId, maxResults: '1000' });
        if (pageToken) params.set('pageToken', pageToken);
        const res = await fetch(`/api/cm360/userprofiles/${profileId}/ads?${params}`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error?.message || `Ads fetch failed (${res.status})`);
        rawAds.push(...(data.ads || []));
        pageToken = data.nextPageToken || '';
      } while (pageToken);

      const mappedAds: Ad[] = rawAds.map((ad: any) => {
        const placementIds = (ad.placementAssignments || [])
          .map((pa: any) => pa.placementId)
          .filter(Boolean);
        const creativeAssignments = ad.creativeRotation?.creativeAssignments || ad.creativeAssignments || [];
        const creativeIds = creativeAssignments
          .map((ca: any) => ca.creativeId)
          .filter(Boolean);
        const active = !!ad.active;

        return {
          id: ad.id,
          name: ad.name || `Ad_${ad.id}`,
          type: ad.type,
          campaignId: ad.campaignId,
          active,
          status: active ? 'Active' : 'Paused',
          placementIds,
          creativeIds,
          startTime: ad.startTime,
          endTime: ad.endTime,
          externalUrl: `https://campaignmanager.google.com/trafficking/#/accounts/${accountId}/campaigns/${ad.campaignId}/explorer/ads/${ad.id}`
        };
      });

      const filtered = placementId
        ? mappedAds.filter(ad => ad.placementIds.includes(placementId))
        : mappedAds;

      setAds((prev) => [...prev.filter((ad) => ad.campaignId !== campaignId), ...filtered]);
      setAdsDrafts({});
      setSelectedAd(prev => (prev && filtered.some(ad => ad.id === prev.id)) ? prev : null);
      return filtered;
    } catch (e) {
      console.error('Fetch ads error:', e);
      setAds((prev) => prev.filter((ad) => ad.campaignId !== campaignId));
      setAdsDrafts({});
      return [];
    } finally {
      setIsAdsLoading(false);
    }
  };

  const updateCreativeStatus = async (creativeIds: string[], active: boolean) => {
    if (!accessToken || !profileId) return { success: 0, failed: creativeIds.length, error: 'No connection' };
    let successCount = 0;
    let failedCount = 0;
    let lastError = '';

    for (const id of creativeIds) {
      try {
        // We use the local proxy to avoid CORS issues.
        const res = await fetch(`/api/cm360/userprofiles/${profileId}/creatives?id=${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ 
            id: id,
            active: active 
          })
        });
        
        if (res.ok) {
          successCount++;
        } else {
          failedCount++;
          const data = await res.json().catch(() => ({}));
          lastError = data.error?.message || `API Error ${res.status}: ${res.statusText}`;
          console.error(`Creative status update failed for ${id}:`, data);
        }
      } catch (e: any) {
        failedCount++;
        lastError = e.message || 'Network error';
        console.error(`Creative status update network error for ${id}:`, e);
      }
    }

    if (successCount > 0 && selectedAdvertiser) {
      await fetchCreativesInternal(accessToken, profileId, selectedAdvertiser.id);
    }

    return { success: successCount, failed: failedCount, error: lastError };
  };

  const bulkRenameCreatives = async (items: { id: string; name: string }[]) => {
    if (!accessToken || !profileId) return { success: 0, failed: items.length, error: 'No connection' };

    let successCount = 0;
    let failedCount = 0;
    let lastError = '';

    for (const item of items) {
      try {
        const attempts: Array<{ url: string; body: any; label: string }> = [
          {
            url: `/api/cm360/userprofiles/${profileId}/creatives?id=${encodeURIComponent(item.id)}`,
            body: { id: item.id, name: item.name },
            label: 'patch.byQuery',
          },
        ];

        let renamed = false;
        for (const attempt of attempts) {
          const res = await fetch(attempt.url, {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(attempt.body)
          });

          if (res.ok) {
            renamed = true;
            break;
          }

          const data = await res.json().catch(() => ({}));
          lastError = data?.error?.message || `Creative rename failed (${res.status}) [${attempt.label}]`;
        }

        if (renamed) {
          successCount++;
        } else {
          failedCount++;
        }
      } catch (e: any) {
        failedCount++;
        lastError = e.message || 'Network error';
      }
    }

    if (successCount > 0 && selectedAdvertiser) {
      await fetchCreativesInternal(accessToken, profileId, selectedAdvertiser.id);
    }

    return { success: successCount, failed: failedCount, error: lastError };
  };

  const bulkRenameAds = async (items: { id: string; name: string }[]) => {
    if (!accessToken || !profileId) return { success: 0, failed: items.length, error: 'No connection' };

    let successCount = 0;
    let failedCount = 0;
    let lastError = '';

    for (const item of items) {
      try {
        const res = await fetch(`/api/cm360/userprofiles/${profileId}/ads?id=${encodeURIComponent(item.id)}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ id: item.id, name: item.name })
        });

        if (res.ok) {
          successCount++;
        } else {
          failedCount++;
          const data = await res.json().catch(() => ({}));
          lastError = data?.error?.message || `Ad rename failed (${res.status})`;
        }
      } catch (e: any) {
        failedCount++;
        lastError = e.message || 'Network error';
      }
    }

    if (successCount > 0 && selectedCampaign) {
      await fetchAds(selectedCampaign.id);
    }

    return { success: successCount, failed: failedCount, error: lastError };
  };

  const copyCreative = async (creativeId: string, destinationAdvertiserId: string) => {
    if (!accessToken || !profileId) return { success: false, error: 'No connection' };
    try {
      console.log(`📡 Iniciando copia de creatividad ${creativeId} al anunciante ${destinationAdvertiserId}...`);
      
      // 1. Get the source creative metadata
      const getRes = await fetch(`/api/cm360/userprofiles/${profileId}/creatives/${creativeId}`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      
      if (!getRes.ok) throw new Error("No se pudo obtener la creatividad de origen.");
      const sourceCreative = await getRes.json();
      
      // 2. Handle Assets (Fix for Error 8061: Creative asset file doesn't exist)
      // In CM360, assets are scoped to an advertiser. To copy a creative, 
      // we must ensure its assets exist in the destination advertiser's library.
      if (sourceCreative.creativeAssets && sourceCreative.creativeAssets.length > 0) {
        console.log(`📦 Migrando ${sourceCreative.creativeAssets.length} assets al nuevo anunciante para evitar error 8061...`);
        
        for (const asset of sourceCreative.creativeAssets) {
          try {
            // We attempt to fetch the asset content from the preview/thumbnail URL 
            // to re-upload it to the destination advertiser.
            const creativeInState = creatives.find(c => c.id === creativeId);
            const assetUrl = creativeInState?.thumbnailUrl || `https://picsum.photos/seed/${asset.assetIdentifier.name}/300/250`;
            
            console.log(`📥 Descargando asset: ${asset.assetIdentifier.name} desde ${assetUrl}`);
            const blobRes = await fetch(assetUrl);
            if (!blobRes.ok) continue;
            
            const blob = await blobRes.blob();
            const file = new File([blob], asset.assetIdentifier.name, { type: blob.type || 'image/png' });

            // Upload asset to destination advertiser
            const metadata = { 
              assetIdentifier: { 
                type: asset.assetIdentifier.type, 
                name: asset.assetIdentifier.name 
              } 
            };
            
            const formData = new FormData();
            formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
            formData.append('file', file);

            const uploadRes = await fetch(`/api/cm360-upload/upload/dfareporting/v5/userprofiles/${profileId}/creativeAssets/${destinationAdvertiserId}/creativeAssets?uploadType=multipart`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${accessToken}` },
              body: formData
            });

            if (uploadRes.ok) {
              console.log(`✅ Asset ${asset.assetIdentifier.name} migrado con éxito.`);
            } else {
              const errData = await uploadRes.json();
              console.warn(`⚠️ No se pudo migrar el asset ${asset.assetIdentifier.name}:`, errData.error?.message);
            }
          } catch (assetErr) {
            console.error(`❌ Error procesando asset ${asset.assetIdentifier.name}:`, assetErr);
          }
        }
      }
      
      // 3. Prepare the new creative object
      // We remove IDs and update the advertiserId
      const { id, accountId, lastModifiedInfo, ...creativeData } = sourceCreative;
      creativeData.advertiserId = destinationAdvertiserId;
      creativeData.name = `${creativeData.name} (Copy)`;
      
      // 4. Insert into destination
      const insertRes = await fetch(`/api/cm360/userprofiles/${profileId}/creatives`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(creativeData)
      });
      
      const data = await insertRes.json();
      if (insertRes.ok) {
        // If the destination is the currently selected advertiser, refresh the list
        if (selectedAdvertiser?.id === destinationAdvertiserId) {
          await fetchCreativesInternal(accessToken, profileId, destinationAdvertiserId);
        }
        return { success: true, id: data.id };
      }
      return { success: false, error: data.error?.message || 'Error al copiar la creatividad' };
    } catch (e: any) {
      console.error("Copy creative error:", e);
      return { success: false, error: e.message || 'Network error' };
    }
  };

  const assignCreativeToPlacement = async (creativeId: string, placementId: string, campaignId: string) => {
    if (!accessToken || !profileId) return { success: false, error: 'No connection' };
    try {
      // 1. Create an Ad
      // We'll create a standard serving ad that links the creative to the placement
      const adRes = await fetch(`/api/cm360/userprofiles/${profileId}/ads`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          campaignId: campaignId,
          name: `Ad_${creativeId}_${placementId}`,
          active: true,
          type: 'AD_SERVING_STANDARD_AD',
          creativeAssignments: [{
            creativeId: creativeId,
            active: true
          }],
          placementAssignments: [{
            placementId: placementId,
            active: true
          }],
          startTime: new Date().toISOString(),
          endTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days default
        })
      });

      const adData = await adRes.json();
      if (adRes.ok) {
        return { success: true, id: adData.id };
      }
      return { success: false, error: adData.error?.message || 'Ad creation failed' };
    } catch (e: any) {
      console.error("Assign creative error:", e);
      return { success: false, error: e.message || 'Network error' };
    }
  };

  const createAd = async (params: { campaignId: string; placementId: string; name: string; creativeId?: string; creativeIds?: string[] }) => {
    const { campaignId, placementId, name, creativeId, creativeIds } = params;
    if (!accessToken || !profileId) return { success: false, error: 'No connection' };
    try {
      const ids = Array.from(new Set([...(creativeIds || []), ...(creativeId ? [creativeId] : [])]));
      for (const id of ids) {
        const association = await associateCreativeWithCampaign(id, campaignId);
        if (!association.success) return { success: false, error: `Campaign association failed: ${association.error}` };
      }
      const startTime = new Date(Date.now() + 60_000);
      const campaignEnd = campaigns.find((campaign) => campaign.id === campaignId)?.endDate;
      const proposedEnd = campaignEnd ? new Date(campaignEnd) : null;
      const endTime = proposedEnd && proposedEnd.getTime() > startTime.getTime()
        ? proposedEnd
        : new Date(startTime.getTime() + 30 * 24 * 60 * 60 * 1000);
      const body: any = {
        campaignId,
        advertiserId: campaigns.find((campaign) => campaign.id === campaignId)?.advertiserId || selectedAdvertiser?.id,
        name,
        active: ids.length > 0,
        type: 'AD_SERVING_STANDARD_AD',
        deliverySchedule: { priority: 'AD_PRIORITY_01', impressionRatio: '1' },
        placementAssignments: [{
          placementId,
          active: true
        }],
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString()
      };
      if (ids.length > 0) {
        body.creativeRotation = {
          type: 'CREATIVE_ROTATION_TYPE_RANDOM',
          weightCalculationStrategy: 'WEIGHT_STRATEGY_EQUAL',
          creativeAssignments: ids.map((id) => ({
            creativeId: id,
            active: true,
            weight: 1,
            clickThroughUrl: { defaultLandingPage: true }
          }))
        };
      }

      const adRes = await fetch(`/api/cm360/userprofiles/${profileId}/ads`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      const adData = await adRes.json();
      if (adRes.ok) {
        await fetchAds(campaignId);
        return { success: true, id: adData.id };
      }
      return { success: false, error: adData.error?.errors?.map((e: any) => e?.message).filter(Boolean).join(' | ') || adData.error?.message || 'Ad creation failed' };
    } catch (e: any) {
      console.error("Create ad error:", e);
      return { success: false, error: e.message || 'Network error' };
    }
  };

  const fetchPlacementGroups = async (campaignId: string): Promise<PlacementGroupSummary[]> => {
    if (!accessToken || !profileId || !campaignId) return [];
    const groups: PlacementGroupSummary[] = [];
    let pageToken: string | undefined;
    try {
      do {
        const params = new URLSearchParams({ campaignIds: campaignId, maxResults: '100' });
        if (pageToken) params.set('pageToken', pageToken);
        const res = await fetch(`/api/cm360/userprofiles/${profileId}/placementGroups?${params.toString()}`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error?.message || `Error ${res.status}`);
        (data.placementGroups || []).forEach((g: any) => groups.push({
          id: String(g.id),
          name: g.name,
          siteId: String(g.siteId || ''),
          placementGroupType: g.placementGroupType,
          childPlacementIds: (g.childPlacementIds || []).map(String),
        }));
        pageToken = data.nextPageToken;
      } while (pageToken);
    } catch (e) {
      console.error('Fetch placement groups error:', e);
    }
    return groups;
  };

  // Creates a CM360 placement group of type PLACEMENT_PACKAGE and then assigns each selected
  // placement to it (placement.placementGroupId). childPlacementIds is read-only in the API,
  // so membership can only be set from the placement side.
  const createPlacementPackage = async (params: CreatePlacementPackageParams): Promise<CreatePlacementPackageResult> => {
    const empty = { assignedPlacementIds: [], failedPlacements: [] };
    if (!accessToken || !profileId) return { success: false, error: 'No connection', ...empty };

    const toNanos = (value: number) => String(Math.round(value * 1e9));

    const pricingSchedule: Record<string, any> = {
      startDate: params.startDate,
      endDate: params.endDate,
      pricingType: params.pricingType,
      capCostOption: params.capCostOption,
      flighted: params.automaticFlighting,
    };
    if (params.testingStartDate) pricingSchedule.testingStartDate = params.testingStartDate;
    if (!params.automaticFlighting && params.flights.length > 0) {
      pricingSchedule.pricingPeriods = params.flights.map((flight) => ({
        startDate: flight.startDate,
        endDate: flight.endDate,
        units: String(Math.max(0, Math.round(flight.units))),
        rateOrCostNanos: toNanos(Math.max(0, flight.rate)),
      }));
    }

    try {
      const res = await fetch(`/api/cm360/userprofiles/${profileId}/placementGroups`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          campaignId: params.campaignId,
          siteId: params.siteId,
          name: params.name,
          placementGroupType: 'PLACEMENT_PACKAGE',
          pricingSchedule,
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.id) {
        const detail = data?.error?.errors?.map((e: any) => e?.message).filter(Boolean).join(' | ');
        return { success: false, error: detail || data?.error?.message || `Package creation failed (${res.status})`, ...empty };
      }

      const groupId = String(data.id);
      const assignedPlacementIds: string[] = [];
      const failedPlacements: { id: string; error: string }[] = [];

      for (const placementId of params.placementIds) {
        try {
          const patchRes = await fetch(`/api/cm360/userprofiles/${profileId}/placements?id=${encodeURIComponent(placementId)}`, {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ id: placementId, placementGroupId: groupId })
          });
          const patchData = await patchRes.json().catch(() => ({}));
          if (patchRes.ok) {
            assignedPlacementIds.push(placementId);
            setPlacements((prev) => prev.map((p) => p.id === placementId
              ? { ...p, originalData: { ...(p.originalData || {}), placementGroupId: groupId } as any }
              : p));
          } else {
            failedPlacements.push({ id: placementId, error: patchData?.error?.message || `HTTP ${patchRes.status}` });
          }
        } catch (e: any) {
          failedPlacements.push({ id: placementId, error: e.message || 'Network error' });
        }
      }

      return { success: true, id: groupId, assignedPlacementIds, failedPlacements };
    } catch (e: any) {
      console.error('Create placement package error:', e);
      return { success: false, error: e.message || 'Network error', ...empty };
    }
  };

  const associateCreativeWithCampaign = async (creativeId: string, campaignId: string) => {
    if (!accessToken || !profileId) return { success: false, error: 'No connection' };
    try {
      const res = await fetch(`/api/cm360/userprofiles/${profileId}/campaigns/${campaignId}/campaignCreativeAssociations`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ creativeId })
      });
      if (res.ok) return { success: true };
      const data = await res.json().catch(() => ({}));
      const error = data?.error?.errors?.map((item: any) => item?.message).filter(Boolean).join(' | ')
        || data?.error?.message || `HTTP ${res.status}`;
      // A repeated association is safe; the caller still checks the actual Default Ads.
      return /already|exists|duplicate/i.test(error)
        ? { success: true }
        : { success: false, error };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error' };
    }
  };

  const assignCreativeToAd = async (creativeId: string, adId: string, campaignId?: string, mode: 'add' | 'replace' = 'add') => {
    if (!accessToken || !profileId) return { success: false, error: 'No connection' };
    try {
      const effectiveCampaignId = campaignId || selectedCampaign?.id;
      if (!effectiveCampaignId) {
        return { success: false, error: 'Select a campaign before assigning creative to an Ad.' };
      }

      const selectedAdData = ads.find((item) => item.id === adId);
      if (selectedAdData && selectedAdData.campaignId !== effectiveCampaignId) {
        return { success: false, error: 'Selected Ad does not belong to the active campaign.' };
      }

      // CM360 requirement: the creative must be associated with the campaign first.
      const associationRes = await fetch(`/api/cm360/userprofiles/${profileId}/campaigns/${effectiveCampaignId}/campaignCreativeAssociations`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ creativeId })
      });

      if (!associationRes.ok) {
        const associationData = await associationRes.json().catch(() => ({}));
        const associationError = associationData?.error?.errors?.map((e: any) => e?.message).filter(Boolean).join(' | ') || associationData?.error?.message || `HTTP ${associationRes.status}`;

        // If the creative is already associated, continue with Ad assignment.
        if (!/already|exists|duplicate/i.test(String(associationError))) {
          return {
            success: false,
            error: `Campaign association failed before ad assignment: ${associationError}`
          };
        }
      }

      const adRes = await fetch(`/api/cm360/userprofiles/${profileId}/ads/${adId}`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      const adData = await adRes.json().catch(() => ({}));
      if (!adRes.ok) {
        return { success: false, error: adData.error?.message || `Could not load Ad ${adId}` };
      }

      if (adData.campaignId && adData.campaignId !== effectiveCampaignId) {
        return { success: false, error: 'Selected Ad belongs to a different campaign.' };
      }

      const currentAssignments = Array.isArray(adData?.creativeRotation?.creativeAssignments)
        ? adData.creativeRotation.creativeAssignments
        : (Array.isArray(adData.creativeAssignments) ? adData.creativeAssignments : []);
      const normalizedAssignments = currentAssignments
        .filter((item: any) => !!item?.creativeId)
        .map((item: any) => ({ ...item, active: item.active !== false }));

      const alreadyAssigned = normalizedAssignments.some((item: any) => String(item.creativeId) === String(creativeId));

      const buildNewAssignmentFromTemplate = () => {
        const template = normalizedAssignments[0] || {};
        const rotationType = adData?.creativeRotation?.type || '';
        const nextAssignment: any = {
          ...template,
          creativeId,
          active: true,
        };

        // These fields are output-only or can collide when duplicating assignment entries.
        delete nextAssignment.id;
        delete nextAssignment.assignmentId;
        delete nextAssignment.kind;
        delete nextAssignment.startTime;
        delete nextAssignment.endTime;

        if (rotationType === 'CREATIVE_ROTATION_TYPE_SEQUENTIAL') {
          const currentSequences = normalizedAssignments
            .map((item: any) => Number(item.sequence))
            .filter((value: number) => Number.isFinite(value) && value > 0);
          const nextSequence = currentSequences.length > 0 ? Math.max(...currentSequences) + 1 : 1;
          nextAssignment.sequence = nextSequence;
          delete nextAssignment.weight;
        } else {
          if (!nextAssignment.weight || Number(nextAssignment.weight) <= 0) nextAssignment.weight = 1;
          delete nextAssignment.sequence;
        }

        return nextAssignment;
      };

      const replacementAssignment = buildNewAssignmentFromTemplate();
      const baseNextAssignments = mode === 'replace'
        ? [replacementAssignment]
        : (alreadyAssigned
          ? normalizedAssignments
          : [...normalizedAssignments, replacementAssignment]);

      // Default Ads of some advertisers (e.g. Air Europa) must always use a fixed landing.
      const adAdvertiserName = advertisers.find((a) => String(a.id) === String(adData.advertiserId))?.name || selectedAdvertiser?.name;
      const forcedDefaultLanding = adData.type === 'AD_SERVING_DEFAULT_AD' ? getForcedDefaultAdLanding(adAdvertiserName) : null;
      const nextAssignments = forcedDefaultLanding
        ? baseNextAssignments.map((item: any) => ({
            ...item,
            clickThroughUrl: { defaultLandingPage: false, customClickThroughUrl: forcedDefaultLanding },
          }))
        : baseNextAssignments;

      const patchPayload = adData?.creativeRotation
        ? {
            id: adId,
            creativeRotation: {
              ...adData.creativeRotation,
              creativeAssignments: nextAssignments,
            },
          }
        : {
            id: adId,
            creativeAssignments: nextAssignments,
          };

      const parseErrorText = async (res: Response) => {
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const json = await res.json().catch(() => ({}));
          const detail = json?.error?.errors?.map((e: any) => e?.message).filter(Boolean).join(' | ');
          return detail || json?.error?.message || `HTTP ${res.status}`;
        }

        const text = await res.text().catch(() => '');
        return text || `HTTP ${res.status}: ${res.statusText}`;
      };

      const hasCreativeAssignment = (adPayload: any) => {
        const assignments = Array.isArray(adPayload?.creativeRotation?.creativeAssignments)
          ? adPayload.creativeRotation.creativeAssignments
          : (Array.isArray(adPayload?.creativeAssignments) ? adPayload.creativeAssignments : []);
        return assignments.some((item: any) => String(item?.creativeId) === String(creativeId));
      };

      const patchAttempts: Array<{ method: 'PATCH' | 'PUT'; url: string; body: any; label: string }> = [];

      if (adData?.creativeRotation) {
        patchAttempts.push({
          method: 'PATCH',
          url: `/api/cm360/userprofiles/${profileId}/ads?id=${encodeURIComponent(adId)}`,
          body: patchPayload,
          label: 'rotation.assignments'
        });
        patchAttempts.push({
          method: 'PATCH',
          url: `/api/cm360/userprofiles/${profileId}/ads?id=${encodeURIComponent(adId)}`,
          body: {
            id: adId,
            creativeRotation: {
              ...adData.creativeRotation,
              creativeAssignments: nextAssignments,
            }
          },
          label: 'rotation.full'
        });
        patchAttempts.push({
          method: 'PUT',
          url: `/api/cm360/userprofiles/${profileId}/ads`,
          body: {
            ...adData,
            id: adId,
            creativeRotation: {
              ...adData.creativeRotation,
              creativeAssignments: nextAssignments,
            },
          },
          label: 'rotation.full.update'
        });
      }

      patchAttempts.push({
        method: 'PATCH',
        url: `/api/cm360/userprofiles/${profileId}/ads?id=${encodeURIComponent(adId)}`,
        body: {
          id: adId,
          creativeAssignments: nextAssignments,
        },
        label: 'top.assignments'
      });
      patchAttempts.push({
        method: 'PUT',
        url: `/api/cm360/userprofiles/${profileId}/ads`,
        body: {
          ...adData,
          id: adId,
          creativeAssignments: nextAssignments,
        },
        label: 'top.assignments.update'
      });

      let patchSucceeded = false;
      const attemptErrors: string[] = [];
      const assignmentContext = `adId=${adId}, creativeId=${creativeId}, campaignId=${effectiveCampaignId}, mode=${mode}`;

      for (const attempt of patchAttempts) {
        const patchRes = await fetch(attempt.url, {
          method: attempt.method,
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(attempt.body)
        });

        if (patchRes.ok) {
          const patchPayload = await patchRes.json().catch(() => ({}));
          if (hasCreativeAssignment(patchPayload)) {
            patchSucceeded = true;
            console.info(`[assignCreativeToAd] CM360 update success (${attempt.label}) :: ${assignmentContext}`);
            break;
          }

          const noOpError = `CM360 accepted ${attempt.label} but returned payload without creative assignment`;
          console.warn(`[assignCreativeToAd] ${noOpError} :: ${assignmentContext}`);
          attemptErrors.push(`${attempt.label}: ${noOpError}`);
          continue;
        }

        const errorText = await parseErrorText(patchRes);
        console.warn(`[assignCreativeToAd] CM360 update failed (${attempt.label}) :: ${assignmentContext} :: ${errorText}`);
        attemptErrors.push(`${attempt.label}: ${errorText}`);
      }

      if (!patchSucceeded) {
        return {
          success: false,
          error: `Failed to assign creative to selected Ad. ${attemptErrors.join(' || ')}`
        };
      }

      let confirmed = false;
      for (let attempt = 0; attempt < 4; attempt++) {
        const verifyRes = await fetch(`/api/cm360/userprofiles/${profileId}/ads/${adId}?cacheBust=${Date.now()}_${attempt}`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });

        const verifyData = await verifyRes.json().catch(() => ({}));
        if (verifyRes.ok && hasCreativeAssignment(verifyData)) {
          confirmed = true;
          console.info(`[assignCreativeToAd] assignment confirmed on verify attempt ${attempt + 1} :: ${assignmentContext}`);
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, 800));
      }

      if (!confirmed) {
        console.warn(`[assignCreativeToAd] assignment not visible after verification :: ${assignmentContext}`);
        return {
          success: false,
          error: 'CM360 accepted update but creative is not visible in Ad assignments yet. Retry assignment in a few seconds.'
        };
      }

      if (effectiveCampaignId) {
        await fetchAds(effectiveCampaignId);
      }

      return { success: true, id: adId };
    } catch (e: any) {
      console.error('Assign creative to ad error:', e);
      return { success: false, error: e.message || 'Network error' };
    }
  };

  const unassignCreativeFromAd = (creativeId: string, adId: string, campaignId?: string, refreshAds = true) =>
    unassignCreativesFromAd([creativeId], adId, campaignId, refreshAds);

  const unassignCreativesFromAd = async (
    creativeIds: string[], adId: string, campaignId?: string, refreshAds = true, scopePlacementIds?: Set<string>,
  ): Promise<UnassignResult> => {
    if (!accessToken || !profileId) return { success: false, error: 'No connection' };
    const removeIds = new Set(creativeIds.map(String));
    try {
      const adRes = await fetch(`/api/cm360/userprofiles/${profileId}/ads/${adId}`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      const adData = await adRes.json().catch(() => ({}));
      if (!adRes.ok) {
        return { success: false, error: adData.error?.message || `Could not load Ad ${adId}` };
      }
      const effectiveCampaignId = campaignId || adData.campaignId || selectedCampaign?.id;

      const currentAssignments = Array.isArray(adData?.creativeRotation?.creativeAssignments)
        ? adData.creativeRotation.creativeAssignments
        : (Array.isArray(adData.creativeAssignments) ? adData.creativeAssignments : []);

      const nextAssignments = currentAssignments.filter((item: any) => !removeIds.has(String(item?.creativeId)));

      if (nextAssignments.length === currentAssignments.length) {
        return { success: true };
      }

      // Filtered unassign on an Ad that also serves placements outside the filter (e.g. a
      // standard Ad shared by DV360 and Quantcast placements): touching its creatives would
      // also change the other placements, so we detach only the in-scope placements instead.
      if (scopePlacementIds) {
        const placementAssignments: any[] = Array.isArray(adData.placementAssignments) ? adData.placementAssignments : [];
        const outside = placementAssignments.filter((pa) => !scopePlacementIds.has(String(pa?.placementId)));
        if (outside.length > 0) {
          const adName = adData.name || adId;
          if (outside.length === placementAssignments.length) return { success: true };
          if (nextAssignments.length > 0) {
            return {
              success: false,
              skipped: true,
              error: `Ad "${adName}" also serves placements outside the filter and has other creatives; it was not changed.`,
            };
          }
          const detachRes = await fetch(`/api/cm360/userprofiles/${profileId}/ads?id=${encodeURIComponent(adId)}`, {
            method: 'PATCH',
            headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: adId, placementAssignments: outside }),
          });
          const detachData = await detachRes.json().catch(() => ({}));
          if (!detachRes.ok) {
            return { success: false, error: detachData?.error?.message || `Could not detach the filtered placements from Ad "${adName}" (${detachRes.status})` };
          }
          const keep = new Set(outside.map((pa) => String(pa.placementId)));
          setAds((prev) => prev.map((ad) => ad.id === adId
            ? { ...ad, placementIds: ad.placementIds.filter((id) => keep.has(String(id))) }
            : ad));
          if (refreshAds && effectiveCampaignId) await fetchAds(effectiveCampaignId);
          return { success: true, detachedPlacements: placementAssignments.length - outside.length };
        }
      }

      const body = adData?.creativeRotation
        ? {
            id: adId,
            creativeRotation: {
              ...adData.creativeRotation,
              creativeAssignments: nextAssignments,
            }
          }
        : {
            id: adId,
            creativeAssignments: nextAssignments,
          };

      const res = await fetch(`/api/cm360/userprofiles/${profileId}/ads?id=${encodeURIComponent(adId)}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = data?.error?.message || `Unassign failed (${res.status})`;
        // CM360 does not accept an active Ad (or a Default Ad) left without creatives.
        return {
          success: false,
          error: nextAssignments.length === 0
            ? `Ad "${adData.name || adId}" would be left without creatives (${message}). Deactivate it or assign another creative first.`
            : message,
        };
      }

      setAds((prev) => prev.map((ad) => ad.id === adId
        ? { ...ad, creativeIds: ad.creativeIds.filter((id) => !removeIds.has(String(id))) }
        : ad));
      if (refreshAds && effectiveCampaignId) await fetchAds(effectiveCampaignId);
      return { success: true };
    } catch (e: any) {
      console.error('Unassign creative from ad error:', e);
      return { success: false, error: e.message || 'Network error' };
    }
  };

  const loginWithToken = async (token: string) => {
    return await handleAuthSuccess(token);
  };

  const switchAccount = (newProfileId: string) => {
    const account = accounts.find(a => a.profileId === newProfileId);
    if (!account || !accessToken) return;

    setProfileId(account.profileId);
    setAccountId(account.accountId);
    localStorage.setItem('cm360_profile_id', account.profileId);
    localStorage.setItem('cm360_account_id', account.accountId);

    setAdvertisers([]);
    setSelectedAdvertiser(null);
    setCampaigns([]);
    setSelectedCampaign(null);
    setPlacements([]);
    setAds([]);
    setSelectedAd(null);
    setCreatives([]);
    setSites([]);
    setLandingPages([]);

    fetchAdvertisersInternal(accessToken, account.profileId);
  };

  const enterDemoMode = () => {
    setAdvertisers(MOCK_ADVERTISERS);
    setCampaigns(MOCK_CAMPAIGNS);
    setPlacements(MOCK_PLACEMENTS);
    setAds([]);
    setCreatives(MOCK_CREATIVES);
    setUser({
      name: "AdOps Demo User",
      email: "demo@adops.pro",
      picture: "https://api.dicebear.com/7.x/bottts/svg?seed=demo"
    });
    setIsAuthenticated(true);
    setConnectionStatus('Disconnected');
  };

  const login = (customClientId?: string) => {
    // Long-lived session: authorization-code flow, the server keeps the refresh token. Only for
    // the app's own OAuth client (its secret is the one on the server).
    const oauth2 = (window as any).google?.accounts?.oauth2;
    const ownClient = !customClientId && !localStorage.getItem('cm360_custom_client_id');
    if (serverSession !== false && ownClient && oauth2?.initCodeClient) {
      let email = '';
      try {
        email = JSON.parse(localStorage.getItem('cm360_user') || '{}').email || '';
      } catch {
        // ignore
      }
      const codeClient = oauth2.initCodeClient({
        client_id: DEFAULT_CLIENT_ID,
        scope: SESSION_SCOPES,
        ux_mode: 'popup',
        // Ask for consent up front: without it Google may skip the consent screen and send no
        // refresh token, and the user had to go through a second Google window to get one.
        prompt: 'consent',
        ...(email ? { login_hint: email } : { select_account: true }),
        callback: async (response: any) => {
          if (response.error || !response.code) {
            window.dispatchEvent(new CustomEvent('cm360_auth_error', { detail: `Google no concedió el acceso (${response.error || 'sin código'}).` }));
            return;
          }
          setConnectionStatus('Connecting');
          const result = await exchangeCode(response.code);
          if (result.ok) {
            setServerSession(true);
            setSessionExpiresAt(result.session.expiresAt);
            await handleAuthSuccess(result.session.token);
            return;
          }
          setConnectionStatus('Disconnected');
          if (result.reason === 'not_configured') {
            setServerSession(false);
            window.dispatchEvent(new CustomEvent('cm360_auth_error', { detail: 'El inicio de sesión largo no está configurado en el servidor. Pulsa de nuevo en Entrar con Google.' }));
          } else if (result.reason === 'no_refresh_token') {
            window.dispatchEvent(new CustomEvent('cm360_auth_error', {
              detail: 'Google ha renovado los permisos para que la sesión dure días. Pulsa otra vez en Entrar con Google y acepta los permisos (solo esta vez).',
            }));
          } else {
            window.dispatchEvent(new CustomEvent('cm360_auth_error', { detail: `No se pudo iniciar la sesión (${result.detail || 'error'}).` }));
          }
        },
        error_callback: (err: any) => {
          setConnectionStatus('Disconnected');
          window.dispatchEvent(new CustomEvent('cm360_auth_error', { detail: `Ventana de Google cerrada o bloqueada (${err?.type || 'error'}).` }));
        },
      });
      codeClient.requestCode();
      return;
    }

    const client = customClientId ? initGsi(customClientId) : tokenClient;
    if (client) {
      try {
        const storedUser = localStorage.getItem('cm360_user');
        const email = storedUser ? JSON.parse(storedUser).email : '';
        client.requestAccessToken(email ? { prompt: '', login_hint: email } : { prompt: 'select_account' });
      } catch {
        client.requestAccessToken({ prompt: 'select_account' });
      }
    } else {
      const errorMsg = "Google Identity Services no se ha cargado correctamente. Recarga la página.";
      window.dispatchEvent(new CustomEvent('cm360_auth_error', { detail: errorMsg }));
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
    setAccessToken(null);
    setProfileId(null);
    setAccountId(null);
    setAccounts([]);
    setUser(null);
    setAds([]);
    setSelectedAd(null);
    setConnectionStatus('Disconnected');
    setSessionExpiresAt(null);
    localStorage.clear();
    endSession();
  };

  const addPlacements = (newPlacements: Placement[]) => setPlacements(prev => [...prev, ...newPlacements]);
  const updatePlacement = (updated: Placement) => setPlacements(prev => prev.map(p => p.id === updated.id ? updated : p));
  const deletePlacement = (id: string) => setPlacements(prev => prev.filter(p => p.id !== id));

  const updatePlacementDraft = (placementId: string, changes: Partial<Placement>) => {
    setPlacementsDrafts(prev => {
      const original = placements.find(p => p.id === placementId);
      const currentDraft = prev[placementId] || original;
      if (!currentDraft) return prev;

      return {
        ...prev,
        [placementId]: { ...currentDraft, ...changes, isDraft: true }
      };
    });
  };

  const updatePlacementName = (placementId: string, newName: string) => {
    updatePlacementDraft(placementId, { name: newName.replace(/_{2,}/g, '_') });
  };

  const updateAdDraft = (adId: string, changes: Partial<Ad>) => {
    setAdsDrafts(prev => {
      const original = ads.find(a => a.id === adId);
      const currentDraft = prev[adId] || original;
      if (!currentDraft) return prev;

      return {
        ...prev,
        [adId]: { ...currentDraft, ...changes, isDraft: true }
      };
    });
  };

  const updateCreativeDraft = (creativeId: string, changes: Partial<Creative>) => {
    setCreativesDrafts(prev => {
      const original = creatives.find(c => c.id === creativeId);
      const currentDraft = prev[creativeId] || original;
      if (!currentDraft) return prev;

      return {
        ...prev,
        [creativeId]: { ...currentDraft, ...changes, isDraft: true }
      };
    });
  };

  const updateAdName = (adId: string, newName: string) => {
    updateAdDraft(adId, { name: newName });
  };

  const updateCreativeName = (creativeId: string, newName: string) => {
    updateCreativeDraft(creativeId, { name: newName.replace(/_{2,}/g, '_') });
  };

  const publishSelectedAdDrafts = async (adIds: string[]) => {
    if (!accessToken || !profileId) return { success: 0, failed: adIds.length, results: [] as {id: string, success: boolean, error?: string}[] };

    let successCount = 0;
    let failedCount = 0;
    const results: {id: string, success: boolean, error?: string}[] = [];

    for (const id of adIds) {
      const draft = adsDrafts[id];
      if (!draft || !draft.name) continue;

      try {
        const res = await fetch(`/api/cm360/userprofiles/${profileId}/ads?id=${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ id, name: draft.name })
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          successCount++;
          results.push({ id, success: true });

          setAds(prev => prev.map(ad => ad.id === id ? { ...ad, name: draft.name as string, isDraft: false } : ad));
          setAdsDrafts(prev => {
            const next = { ...prev };
            delete next[id];
            return next;
          });
        } else {
          failedCount++;
          results.push({ id, success: false, error: data?.error?.message || `API Error ${res.status}` });
        }
      } catch (e: any) {
        failedCount++;
        results.push({ id, success: false, error: e.message || 'Network error' });
      }
    }

    return { success: successCount, failed: failedCount, results };
  };

  const publishSelectedCreativeDrafts = async (creativeIds: string[]) => {
    if (!accessToken || !profileId) return { success: 0, failed: creativeIds.length, results: [] as {id: string, success: boolean, error?: string}[] };

    let successCount = 0;
    let failedCount = 0;
    const results: {id: string, success: boolean, error?: string}[] = [];
    const scheduleNotes: string[] = [];

    for (const id of creativeIds) {
      const draft = creativesDrafts[id];
      const creative = creatives.find((c) => c.id === id);
      if (!draft || !creative) continue;

      try {
        const nextName = typeof draft.name === 'string' ? draft.name : creative.name;
        const nextActive = typeof draft.active === 'boolean' ? draft.active : creative.active;
        const landingBySite = draft.landingBySite && Object.keys(draft.landingBySite).length > 0 ? draft.landingBySite : null;
        const nextEndDate = typeof draft.endDate === 'string' ? draft.endDate : creative.endDate;
        const nextStartDate = typeof draft.startDate === 'string' ? draft.startDate : creative.startDate;
        const nextStartTime = typeof draft.startTime === 'string' ? draft.startTime : (creative.startTime || '00:00');

        const changedName = nextName !== creative.name;
        const changedActive = nextActive !== creative.active;
        const changedLanding = !!landingBySite;
        const changedEndDate = typeof draft.endDate === 'string' && draft.endDate !== creative.endDate;
        const changedStartDate = !!nextStartDate && (
          (typeof draft.startDate === 'string' && draft.startDate !== creative.startDate)
          || (typeof draft.startTime === 'string' && draft.startTime !== (creative.startTime || '00:00'))
        );

        if (!changedName && !changedActive && !changedLanding && !changedEndDate && !changedStartDate) {
          successCount++;
          results.push({ id, success: true });
          setCreativesDrafts(prev => {
            const next = { ...prev };
            delete next[id];
            return next;
          });
          continue;
        }

        const attempts: Array<{ url: string; body: any }> = [];

        const baseBody: Record<string, any> = { id };
        const baseMask: string[] = [];

        if (changedName) {
          baseBody.name = nextName;
          baseMask.push('name');
        }

        if (changedActive) {
          baseBody.active = nextActive;
          baseMask.push('active');
        }

        if (baseMask.length > 0) {
          attempts.push({
            // CM360 v5 patches by query (`creatives?id=`); `creatives/{id}` only exists for GET.
            url: `/api/cm360/userprofiles/${profileId}/creatives?id=${encodeURIComponent(id)}`,
            body: baseBody
          });
        }

        let creativePatchSuccess = !changedName && !changedActive;
        let landingPatchSuccess = !changedLanding;
        let endDatePatchSuccess = !changedEndDate;
        let startDatePatchSuccess = !changedStartDate;
        let lastError = '';

        if (!creativePatchSuccess) {
          for (const attempt of attempts) {
            const res = await fetch(attempt.url, {
              method: 'PATCH',
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify(attempt.body)
            });

            if (res.ok) {
              creativePatchSuccess = true;
              break;
            }

            const data = await res.json().catch(() => ({}));
            lastError = data?.error?.message || `Creative update failed (${res.status}: ${res.statusText})`;
          }
        }

        if (changedLanding && landingBySite) {
          {
            const linkedAds: any[] = [];
            let pageToken: string | undefined;

            do {
              const params = new URLSearchParams({ creativeIds: id, maxResults: '100' });
              if (pageToken) params.set('pageToken', pageToken);
              const adsRes = await fetch(`/api/cm360/userprofiles/${profileId}/ads?${params.toString()}`, {
                headers: { Authorization: `Bearer ${accessToken}` }
              });
              const adsData = await adsRes.json().catch(() => ({}));
              if (!adsRes.ok) {
                lastError = adsData?.error?.message || `Could not load Ads for creative ${id}.`;
                linkedAds.length = 0;
                break;
              }
              linkedAds.push(...(adsData.ads || []));
              pageToken = adsData.nextPageToken;
            } while (pageToken);

            if (linkedAds.length === 0) {
              landingPatchSuccess = false;
              if (!lastError) lastError = 'No Ads are linked to this creative. Landing pages are applied to Creative assignments in CM360.';
            } else {
              // Resolve the Site of every placement used by the linked Ads (state first, then API).
              const placementSite = new Map<string, string>(placements.map((p) => [String(p.id), String(p.siteId)]));
              const missingPlacementIds = Array.from(new Set(linkedAds.flatMap((ad: any) =>
                (ad.placementAssignments || []).map((pa: any) => String(pa.placementId)))))
                .filter((pid) => pid && !placementSite.has(pid));
              for (let offset = 0; offset < missingPlacementIds.length; offset += 50) {
                const params = new URLSearchParams({ maxResults: '100' });
                missingPlacementIds.slice(offset, offset + 50).forEach((pid) => params.append('ids', pid));
                const plRes = await fetch(`/api/cm360/userprofiles/${profileId}/placements?${params.toString()}`, {
                  headers: { Authorization: `Bearer ${accessToken}` }
                });
                const plData = await plRes.json().catch(() => ({}));
                (plData.placements || []).forEach((p: any) => placementSite.set(String(p.id), String(p.siteId)));
              }

              const creativeAdvertiserName = selectedAdvertiser?.name;
              const forcedDefaultLanding = getForcedDefaultAdLanding(creativeAdvertiserName);
              const conflicts: string[] = [];
              let touchedAds = 0;
              landingPatchSuccess = true;

              for (const linkedAd of linkedAds) {
                const adSiteIds = Array.from(new Set((linkedAd.placementAssignments || [])
                  .map((pa: any) => placementSite.get(String(pa.placementId)))
                  .filter(Boolean))) as string[];
                const editedSiteIds = adSiteIds.filter((siteId) => !!landingBySite[siteId]);
                // Ads that only serve on Sites not being edited keep their current landing.
                if (editedSiteIds.length === 0) continue;

                let target: { landingPageId?: string; url?: string };
                if (linkedAd.type === 'AD_SERVING_DEFAULT_AD' && forcedDefaultLanding) {
                  target = { url: forcedDefaultLanding };
                } else {
                  const distinctTargets = new Set(editedSiteIds.map((siteId) => JSON.stringify(landingBySite[siteId])));
                  if (distinctTargets.size > 1 || editedSiteIds.length < adSiteIds.length) {
                    // One Ad assignment has a single landing: it cannot differ per Site inside the same Ad.
                    conflicts.push(linkedAd.name || linkedAd.id);
                    continue;
                  }
                  target = landingBySite[editedSiteIds[0]];
                }

                const clickThroughUrl = target.landingPageId
                  ? { defaultLandingPage: false, landingPageId: target.landingPageId }
                  : { defaultLandingPage: false, customClickThroughUrl: target.url };

                const rotation = linkedAd.creativeRotation;
                const assignments = Array.isArray(rotation?.creativeAssignments) ? rotation.creativeAssignments : [];
                let matchedAssignment = false;
                const updatedAssignments = assignments.map((assignment: any) => {
                  if (String(assignment.creativeId) !== String(id)) return assignment;
                  matchedAssignment = true;
                  return { ...assignment, clickThroughUrl };
                });

                if (!matchedAssignment) continue;
                touchedAds++;

                const adRes = await fetch(
                  `/api/cm360/userprofiles/${profileId}/ads?id=${encodeURIComponent(linkedAd.id)}`,
                  {
                    method: 'PATCH',
                    headers: {
                      Authorization: `Bearer ${accessToken}`,
                      'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                      id: linkedAd.id,
                      creativeRotation: { ...rotation, creativeAssignments: updatedAssignments }
                    })
                  }
                );

                if (!adRes.ok) {
                  const adData = await adRes.json().catch(() => ({}));
                  landingPatchSuccess = false;
                  lastError = adData?.error?.message || `Landing page update failed for Ad ${linkedAd.id} (${adRes.status}: ${adRes.statusText})`;
                  break;
                }
              }

              if (landingPatchSuccess && conflicts.length > 0) {
                landingPatchSuccess = false;
                lastError = `Landing no aplicada en ${conflicts.length} Ad(s) que sirven en varios Sites con landings distintas o no editados: ${conflicts.join(', ')}.`;
              } else if (landingPatchSuccess && touchedAds === 0) {
                landingPatchSuccess = false;
                lastError = 'La creatividad no tiene Ads en los Sites seleccionados.';
              }
            }
          }
        }

        // Dates live on this creative's assignment inside each Ad (not on the Ad itself, which
        // would move every other creative of the Ad and fail with CM360 error 12049).
        if ((changedEndDate || changedStartDate) && creativePatchSuccess) {
          const schedule = await scheduleCreativeInAds({
            profileId,
            accessToken,
            creativeId: id,
            startTime: changedStartDate && nextStartDate ? localDateTimeToIso(nextStartDate, nextStartTime) : undefined,
            endTime: changedEndDate && nextEndDate ? localDateTimeToIso(nextEndDate, undefined, true) : undefined,
          });
          if (schedule.errors.length > 0) {
            endDatePatchSuccess = !changedEndDate;
            startDatePatchSuccess = !changedStartDate;
            lastError = schedule.errors.join(' · ');
          } else {
            endDatePatchSuccess = true;
            startDatePatchSuccess = true;
            if (schedule.clampedAds.length > 0) {
              scheduleNotes.push(`${nextName}: fechas ajustadas a las del Ad en ${schedule.clampedAds.join(', ')}`);
            }
          }
        } else if ((changedEndDate || changedStartDate) && !creativePatchSuccess) {
          endDatePatchSuccess = !changedEndDate;
          startDatePatchSuccess = !changedStartDate;
        }

        if (creativePatchSuccess && landingPatchSuccess && endDatePatchSuccess && startDatePatchSuccess) {
          successCount++;
          results.push({ id, success: true });

          setCreatives(prev => prev.map(c => c.id === id ? {
            ...c,
            ...(changedName ? { name: nextName } : {}),
            ...(changedActive ? { active: nextActive, status: nextActive ? 'Active' : 'Paused' } : {}),
            ...(changedEndDate ? { endDate: nextEndDate } : {}),
            ...(changedStartDate ? { startDate: nextStartDate, startTime: nextStartTime } : {}),
            isDraft: false,
          } : c));
          setCreativesDrafts(prev => {
            const next = { ...prev };
            delete next[id];
            return next;
          });
        } else {
          failedCount++;
          results.push({ id, success: false, error: lastError || 'Unknown error' });
        }
      } catch (e: any) {
        failedCount++;
        results.push({ id, success: false, error: e.message || 'Network error' });
      }
    }

    if (successCount > 0 && selectedAdvertiser) {
      await fetchCreativesInternal(accessToken, profileId, selectedAdvertiser.id);
    }

    return { success: successCount, failed: failedCount, results, notes: scheduleNotes };
  };

  const publishSelectedDrafts = async (placementIds: string[]) => {
    if (!accessToken || !profileId) return { success: 0, failed: placementIds.length, results: [] };
    
    let successCount = 0;
    let failedCount = 0;
    const results: {id: string, success: boolean, error?: string}[] = [];

    const getTagFormatsForCompatibility = (compatibility?: string) => {
      if (compatibility === 'IN_STREAM_VIDEO' || compatibility === 'IN_STREAM_AUDIO') {
        return ['PLACEMENT_TAG_INSTREAM_VIDEO_PREFETCH'];
      }
      return ['PLACEMENT_TAG_STANDARD'];
    };

    for (const id of placementIds) {
      // Edited placements live in placementsDrafts; ones made with New Placement are only in placements (no cmId yet).
      const draft = placementsDrafts[id] || placements.find((p) => p.id === id && !p.cmId);
      if (!draft) continue;

      try {
        const isNew = !draft.cmId;
        const url = isNew 
          ? `/api/cm360/userprofiles/${profileId}/placements`
          : `/api/cm360/userprofiles/${profileId}/placements?id=${encodeURIComponent(draft.cmId)}`;
        
        const method = isNew ? 'POST' : 'PATCH';
        
        // Prepare body
        const body: any = {
          campaignId: draft.campaignId,
          name: draft.name,
          siteId: draft.siteId,
          compatibility: draft.compatibility,
          pricingSchedule: {
            startDate: draft.startDate,
            endDate: draft.endDate
          }
        };

        if (!isNew) {
          body.id = draft.cmId;
        }

        if (isNew) {
          body.size = {
            width: draft.size.includes('x') ? draft.size.split('x')[0] : '300',
            height: draft.size.includes('x') ? draft.size.split('x')[1] : '250'
          };
          body.tagFormats = getTagFormatsForCompatibility(draft.compatibility);
          body.paymentSource = 'PLACEMENT_AGENCY_PAID';
          body.pricingSchedule.pricingType = 'PRICING_TYPE_CPM';
        }

        const res = await fetch(url, {
          method,
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(body)
        });

        const data = await res.json().catch(async () => {
          const text = await res.text().catch(() => '');
          return { error: { message: text || `HTTP ${res.status}: ${res.statusText}` } };
        });

        if (res.ok) {
          successCount++;
          results.push({ id, success: true });
          
          // Update main state and clear draft
          const updatedPlacement: Placement = {
            ...draft,
            cmId: data.id,
            id: isNew ? data.id : draft.id, // If it was a local ID, update to CM ID
            isDraft: false,
            originalData: data
          };

          setPlacements(prev => {
            if (isNew) {
              return prev.map(p => p.id === id ? updatedPlacement : p);
            }
            return prev.map(p => p.id === id ? updatedPlacement : p);
          });

          setPlacementsDrafts(prev => {
            const newDrafts = { ...prev };
            delete newDrafts[id];
            return newDrafts;
          });
        } else {
          failedCount++;
          results.push({ id, success: false, error: data.error?.message || `API Error ${res.status}` });
        }
      } catch (e: any) {
        failedCount++;
        results.push({ id, success: false, error: e.message });
      }
    }

    return { success: successCount, failed: failedCount, results };
  };

  return (
    <AppContext.Provider value={{
      advertisers, campaigns, campaignsDrafts, placements, placementsDrafts, ads, adsDrafts, creatives, creativesDrafts, sites, landingPages,
      selectedAdvertiser, selectedCampaign, selectedAd, currentView, isGlobalSearchActive,
      setSelectedAdvertiser, setSelectedCampaign, setSelectedAd, setCurrentView, setIsGlobalSearchActive, guideTarget, openGuide,
      addPlacements, updateCampaignDraft, updatePlacement, updatePlacementDraft, updatePlacementName, updateAdDraft, updateCreativeDraft, updateAdName, updateCreativeName, deletePlacement, publishSelectedDrafts, publishSelectedAdDrafts, publishSelectedCreativeDrafts,
      connectionStatus, isAuthenticated, accessToken, profileId, accountId, accounts, switchAccount, user, login, loginWithToken, enterDemoMode, logout,
      fetchAdvertisers, fetchCampaigns, fetchPlacements, fetchAds, fetchCreatives, fetchAllCreatives, fetchCreativesByIds, fetchSites, fetchLandingPages, createCampaign, updateCampaignStatus, pushCampaigns, isCampaignsLoading, pushPlacements, uploadCreative, updateCreativeStatus, copyCreative, assignCreativeToPlacement, createAd, fetchPlacementGroups, createPlacementPackage, assignCreativeToAd, associateCreativeWithCampaign, unassignCreativeFromAd, unassignCreativesFromAd, isAdsLoading
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
