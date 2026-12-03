
import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Ad, Creative, Placement, Site } from '../types';
import { CM360_ERROR_MAPPING, NAMING_TAXONOMY } from '../constants';
import { 
  Search, 
  Filter, 
  Grid, 
  List, 
  ExternalLink, 
  MoreVertical,
  Image as ImageIcon,
  FileCode,
  Video,
  RefreshCw,
  AlertCircle,
  Copy,
  Check,
  Plus,
  HelpCircle,
  ChevronDown as ChevronDownIcon,
  X as XIcon,
  SearchCode,
  UploadCloud,
  Loader2,
  Unlink
} from 'lucide-react';
import Toast from './Toast';
import CreativeBulkEditPanel from './CreativeBulkEditPanel';

const CreativeGrid: React.FC = () => {
  const { 
    creatives, 
    selectedAdvertiser, 
    selectedCampaign, 
    setSelectedAdvertiser,
    setSelectedCampaign,
    fetchCreatives, 
    connectionStatus, 
    uploadCreative, 
    accountId,
    profileId,
    accessToken,
    isGlobalSearchActive,
    setIsGlobalSearchActive,
    advertisers,
    fetchAllCreatives,
    copyCreative,
    campaigns,
    placements,
    ads,
    sites,
    fetchCampaigns,
    fetchPlacements,
    fetchSites,
    fetchAds,
    fetchCreativesByIds,
    assignCreativeToPlacement,
    assignCreativeToAd,
    associateCreativeWithCampaign,
    createAd,
    unassignCreativesFromAd,
    creativesDrafts,
    fetchLandingPages
  } = useApp();
  // Context methods are recreated on provider renders. Keep their latest implementations
  // available without making data-loading effects rerun after every unrelated state update.
  const fetchersRef = React.useRef({ fetchAllCreatives, fetchLandingPages, fetchAds, fetchPlacements, fetchCampaigns });
  fetchersRef.current = { fetchAllCreatives, fetchLandingPages, fetchAds, fetchPlacements, fetchCampaigns };
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [loading, setLoading] = useState(false);
  const [activeActionMenu, setActiveActionMenu] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isBulkEditPanelOpen, setIsBulkEditPanelOpen] = useState(false);
  const [bulkEditInitialIds, setBulkEditInitialIds] = useState<string[] | undefined>(undefined);
  const [isNewMenuOpen, setIsNewMenuOpen] = useState(false);

  // Campaign / Ads / Placements filter bar (top toolbar) + row multiselection for the main
  // Creatives table. "selected*" = pending choices in the dropdowns; "applied*" = what the
  // "Cargar" button has actually resolved into a CM360 fetch and applied to the table.
  const [filterCampaignIds, setFilterCampaignIds] = useState<Set<string>>(() => new Set(selectedCampaign?.id ? [selectedCampaign.id] : []));
  const [campaignFilterSearch, setCampaignFilterSearch] = useState('');
  const [appliedCampaignIds, setAppliedCampaignIds] = useState<Set<string>>(new Set());
  const [isCampaignFilterOpen, setIsCampaignFilterOpen] = useState(false);
  const [appliedCreativeIds, setAppliedCreativeIds] = useState<Set<string> | null>(null);
  const [filterLoadedCreatives, setFilterLoadedCreatives] = useState<Creative[]>([]);
  const [selectedAdIds, setSelectedAdIds] = useState<Set<string>>(new Set());
  const [appliedAdIds, setAppliedAdIds] = useState<Set<string>>(new Set());
  const [isAdFilterOpen, setIsAdFilterOpen] = useState(false);
  const [adFilterSearch, setAdFilterSearch] = useState('');
  const [selectedSiteFilterIds, setSelectedSiteFilterIds] = useState<Set<string>>(new Set());
  const [appliedSiteFilterIds, setAppliedSiteFilterIds] = useState<Set<string>>(new Set());
  const [isSiteFilterOpen, setIsSiteFilterOpen] = useState(false);
  const [siteFilterSearch, setSiteFilterSearch] = useState('');
  const [selectedPlacementIds, setSelectedPlacementIds] = useState<Set<string>>(new Set());
  const [appliedPlacementIds, setAppliedPlacementIds] = useState<Set<string>>(new Set());
  const [isPlacementFilterOpen, setIsPlacementFilterOpen] = useState(false);
  const [placementFilterSearch, setPlacementFilterSearch] = useState('');
  const [isLoadingPlacementCreatives, setIsLoadingPlacementCreatives] = useState(false);
  const [selectedCreativeIds, setSelectedCreativeIds] = useState<Set<string>>(new Set());
  const [assignmentAdIdsByCreative, setAssignmentAdIdsByCreative] = useState<Record<string, string[]>>({});
  /** Ads matched by the last "Cargar" (campaign + site + placement + ad filters). */
  const [filterScopeAdIds, setFilterScopeAdIds] = useState<Set<string>>(new Set());
  /** Placements allowed by the last "Cargar" (site + placement filters); null = all of the campaign. */
  const [filterScopePlacementIds, setFilterScopePlacementIds] = useState<Set<string> | null>(null);
  const [isLoadingAssignments, setIsLoadingAssignments] = useState(false);
  const [isUnassigningCreatives, setIsUnassigningCreatives] = useState(false);

  // Naming Convention States
  const [namingPrefix, setNamingPrefix] = useState('');
  const [namingSuffix, setNamingSuffix] = useState('');
  const [includeDate, setIncludeDate] = useState(true);
  
  // Modals States
  const [activeModal, setActiveModal] = useState<'advertiser' | 'campaign' | 'placement' | null>(null);
  const [creativeToAssign, setCreativeToAssign] = useState<Creative | null>(null);
  const [destAdvertiserId, setDestAdvertiserId] = useState('');
  const [destCampaignId, setDestCampaignId] = useState('');
  const [destPlacementId, setDestPlacementId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  
  // Batch Upload States
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [batchProgress, setBatchProgress] = useState<{current: number, total: number, status: string} | null>(null);
  
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [customName, setCustomName] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('Display');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedTech, setSelectedTech] = useState((NAMING_TAXONOMY.Tech[0] || 'dv360').toUpperCase());
  const [uploadAdId, setUploadAdId] = useState('');
  const [uploadAssignMode, setUploadAssignMode] = useState<'add' | 'replace'>('add');
  const [batchAssignmentMode, setBatchAssignmentMode] = useState<'auto' | 'single' | 'none'>('auto');
  const [batchPlans, setBatchPlans] = useState<Array<{
    file: File;
    finalSize: string;
    sizeFromName: string | null;
    sizeFromFile: string | null;
    mismatch: boolean;
    candidateAds: Ad[];
    selectedAdIds: string[];
    assignmentReason: string;
    manualConfirmed: boolean;
  }>>([]);
  const [manualPlanIndex, setManualPlanIndex] = useState<number | null>(null);
  const [manualAdSearch, setManualAdSearch] = useState('');
  const [applyManualSelectionToSameSize, setApplyManualSelectionToSameSize] = useState(true);
  const [isErrorGuideOpen, setIsErrorGuideOpen] = useState(false);

  // Sites multi-select (replaces the static "Tech" naming token for Batch Upload)
  const [selectedSiteIds, setSelectedSiteIds] = useState<Set<string> | null>(null);

  // Batch Upload Report (per-file detail shown after a batch run completes)
  type BatchReportRow = {
    fileName: string;
    size: string;
    siteNames: string;
    adName: string | null;
    status: 'assigned' | 'uploaded_only' | 'skipped' | 'assign_failed' | 'upload_failed';
    detail: string;
    link: string | null;
    defaultInfo?: { ok: boolean; text: string };
  };
  const [batchReport, setBatchReport] = useState<BatchReportRow[] | null>(null);

  // Batch Upload -> Default Ads. Most batches replace the Default Ad creative of each size,
  // so the option is on by default and the choice is remembered per browser.
  const [assignToDefaultAds, setAssignToDefaultAds] = useState<boolean>(() => {
    try { return localStorage.getItem('cm360_batch_default_ads') !== 'false'; } catch { return true; }
  });
  const [defaultAssignMode, setDefaultAssignMode] = useState<'replace' | 'add'>('replace');
  const [createMissingDefaultAds, setCreateMissingDefaultAds] = useState(true);
  type DefaultPlanEntry = { size: string; files: Array<{ fileId: string; name: string; setKey: string }>; defaultAds: Ad[]; missingPlacements: Placement[] };
  const [defaultChoice, setDefaultChoice] = useState<{
    entries: DefaultPlanEntry[];
    sets: Array<{ key: string; sizes: string[] }>;
    selection: Record<string, string>;
    selectedSetKey: string;
  } | null>(null);
  // size -> fileId chosen as default ('' = no default for that size). null = not resolved yet.
  const defaultSelectionRef = React.useRef<Record<string, string> | null>(null);

  useEffect(() => {
    try { localStorage.setItem('cm360_batch_default_ads', String(assignToDefaultAds)); } catch { /* ignore */ }
  }, [assignToDefaultAds]);
  const [listColumnWidths, setListColumnWidths] = useState({
    preview: 110,
    name: 420,
    type: 180,
    size: 170,
    status: 150,
    assignment: 170,
  });

  const isDefaultAd = (ad: Ad) => ad.type === 'AD_SERVING_DEFAULT_AD' || (!ad.type && /default/i.test(ad.name || ''));

  const campaignAds = selectedCampaign
    ? ads.filter((ad) => ad.campaignId === selectedCampaign.id)
    : [];
  const selectableCampaignAds = campaignAds.filter((ad) => !isDefaultAd(ad));

  const campaignPlacements = selectedCampaign
    ? placements.filter((p) => p.campaignId === selectedCampaign.id)
    : [];

  // Independent from selectedCampaign/campaignAds/campaignPlacements above (used by the
  // Batch Upload flow) — this is the data backing the Campaign/Ads/Placements filter bar,
  // which can point at a different campaign than the sidebar's current selection.
  const filterCampaignIdsKey = Array.from(filterCampaignIds).sort().join(',');
  const filterCampaignIdList = filterCampaignIdsKey ? filterCampaignIdsKey.split(',') : [];
  const filterCampaignAds = filterCampaignIdList.length > 0
    ? ads.filter((ad) => filterCampaignIds.has(ad.campaignId) && !isDefaultAd(ad))
    : [];
  const filterCampaignPlacements = filterCampaignIdList.length > 0
    ? placements.filter((p) => filterCampaignIds.has(p.campaignId))
    : [];
  // Start from placements that currently have creatives assigned through a non-default Ad.
  const filterCampaignAdsWithCreatives = filterCampaignAds.filter((ad) => ad.creativeIds.length > 0);
  const placementIdsWithCreatives = new Set(
    filterCampaignAdsWithCreatives
      .flatMap((ad) => ad.placementIds)
  );
  const filterCampaignPlacementsWithCreatives = filterCampaignPlacements.filter((p) =>
    placementIdsWithCreatives.has(p.id) &&
    (selectedSiteFilterIds.size === 0 || selectedSiteFilterIds.has(p.siteId))
  );
  const filterCampaignSitesWithCreatives: Site[] = Array.from(new Set(
    filterCampaignPlacements.filter((p) => placementIdsWithCreatives.has(p.id)).map((p) => p.siteId)
  )).map((siteId) => sites.find((site) => site.id === siteId)).filter((site): site is Site => !!site);
  // Ads follow Placements in the CM360 hierarchy, so narrow the Ad choices from the
  // pending Placement selection. Ads without creatives cannot produce table rows.
  const filterableCampaignAds = filterCampaignAdsWithCreatives.filter((ad) =>
    (selectedSiteFilterIds.size === 0 || ad.placementIds.some((id) =>
      filterCampaignPlacements.some((placement) => placement.id === id && selectedSiteFilterIds.has(placement.siteId))
    )) && (selectedPlacementIds.size === 0 || ad.placementIds.some((id) => selectedPlacementIds.has(id)))
  );
  const campaignSites: Site[] = (() => {
    const uniqueSiteIds = Array.from(new Set(campaignPlacements.map((p) => p.siteId).filter(Boolean)));
    return uniqueSiteIds
      .map((siteId) => sites.find((s) => s.id === siteId))
      .filter((s): s is Site => !!s);
  })();
  const effectiveSelectedSiteIds: Set<string> = selectedSiteIds ?? new Set(campaignSites.map((s) => s.id));

  const startListResize = (column: keyof typeof listColumnWidths, startX: number, startWidth: number) => {
    const onMouseMove = (event: MouseEvent) => {
      const delta = event.clientX - startX;
      setListColumnWidths((prev) => ({
        ...prev,
        [column]: Math.max(100, Math.min(650, startWidth + delta)),
      }));
    };
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  useEffect(() => {
    if (activeModal === 'campaign' && destAdvertiserId) {
      fetchersRef.current.fetchCampaigns(destAdvertiserId);
    }
  }, [activeModal, destAdvertiserId]);

  useEffect(() => {
    if (activeModal === 'placement' && destCampaignId) {
      fetchersRef.current.fetchPlacements(destCampaignId);
    }
  }, [activeModal, destCampaignId]);
  
  const CREATIVE_SPECS: Record<string, string[]> = {
    'Display': ['970x250', '970x90', '728x90', '300x250', '160x600', '300x600', '300x1050', '468x60', '250x250', '200x200'],
    'Mobile Display': ['320x50', '300x50', '320x480', '480x320'],
    'Tracking': ['1x1'],
    'Rich Media': ['728x90', '300x250', '160x600', '300x600', 'Interstitial'],
    'Video': ['In-stream', 'Companion 300x250', 'Companion 728x90', 'Companion 300x60', 'Companion 160x600']
  };
  
  const CREATIVE_FORMATS = Object.keys(CREATIVE_SPECS);
  const TECH_OPTIONS = NAMING_TAXONOMY.Tech.map((tech) => tech.toUpperCase());
  
  const [toast, setToast] = useState<{show: boolean, type: 'success' | 'error' | 'loading', message: string, details?: string, link?: string}>({
    show: false,
    type: 'loading',
    message: ''
  });

  const normalizeSize = (value?: string | null): string | null => {
    if (!value) return null;
    const match = value.match(/(\d+)\s*[x×]\s*(\d+)/i);
    if (!match) return null;
    return `${parseInt(match[1], 10)}x${parseInt(match[2], 10)}`;
  };

  const extractSizeFromName = (name: string): string | null => {
    const match = name.match(/(\d+)\s*[x×]\s*(\d+)(?:[_-]\d+)?/i);
    if (!match) return null;
    return `${parseInt(match[1], 10)}x${parseInt(match[2], 10)}`;
  };

  const collapseUnderscores = (value: string): string => value.replace(/_{2,}/g, '_');

  const toNameToken = (value?: string | null): string => (value || '').trim().replace(/\s+/g, '_');

  const joinNameTokens = (tokens: Array<string | null | undefined>): string => {
    return collapseUnderscores(tokens.map(toNameToken).filter(Boolean).join('_'));
  };

  const getFileNameWithoutExtension = (fileName: string): string => {
    return fileName.replace(/\.[^./\\]+$/, '');
  };

  const formatBatchDateToken = (date = new Date()): string => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}${month}${date.getFullYear()}`;
  };

  const buildBatchCreativeName = (
    fileName: string,
    prefix: string,
    suffix: string,
    dateToken: string,
  ): string => {
    return joinNameTokens([prefix, getFileNameWithoutExtension(fileName), suffix, dateToken]);
  };

  const getImageSize = (file: File): Promise<string | null> => {
    return new Promise((resolve) => {
      if (!file.type.startsWith('image/')) {
        resolve(null);
        return;
      }

      try {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          const size = `${img.naturalWidth || img.width}x${img.naturalHeight || img.height}`;
          URL.revokeObjectURL(url);
          resolve(normalizeSize(size));
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve(null);
        };
        img.src = url;
      } catch {
        resolve(null);
      }
    });
  };

  const getAdsBySize = (sourceAds: Ad[] = campaignAds): Map<string, Ad[]> => {
    const map = new Map<string, Ad[]>();
    sourceAds.forEach((ad) => {
      const uniqueSizes = new Set<string>();
      ad.placementIds.forEach((placementId) => {
        const placement = placements.find((p) => p.id === placementId);
        if (!placement) return;
        if (!effectiveSelectedSiteIds.has(placement.siteId)) return;
        const size = normalizeSize(placement.size || null);
        if (size) uniqueSizes.add(size);
      });

      uniqueSizes.forEach((size) => {
        if (!map.has(size)) map.set(size, []);
        map.get(size)!.push(ad);
      });
    });
    return map;
  };

  const getDefaultAdsBySize = (sourceAds: Ad[] = campaignAds): Map<string, Ad[]> => {
    const map = new Map<string, Ad[]>();
    sourceAds.filter(isDefaultAd).forEach((ad) => {
      ad.placementIds.forEach((placementId) => {
        const placement = campaignPlacements.find((p) => p.id === placementId);
        if (!placement || !effectiveSelectedSiteIds.has(placement.siteId)) return;
        const size = normalizeSize(placement.size || null);
        if (!size) return;
        if (!map.has(size)) map.set(size, []);
        if (!map.get(size)!.some((item) => item.id === ad.id)) map.get(size)!.push(ad);
      });
    });
    return map;
  };

  const getMatchingDefaultPlacements = (size: string) => campaignPlacements.filter((placement) =>
    effectiveSelectedSiteIds.has(placement.siteId)
    && normalizeSize(placement.size || null) === size
    && (selectedFormat === 'Video' ? placement.compatibility === 'IN_STREAM_VIDEO' : placement.compatibility === 'DISPLAY')
  );

  const getMissingDefaultPlacements = (size: string, sourceAds: Ad[]) => {
    const covered = new Set(sourceAds.filter(isDefaultAd).flatMap((ad) => ad.placementIds));
    return getMatchingDefaultPlacements(size).filter((placement) => !covered.has(placement.id));
  };

  const getFileId = (file: File) => `${file.name}|${file.size}|${file.lastModified}`;

  // A "set" (juego) groups files that share the same name once the size token is removed,
  // e.g. ae-es_nuevasrutas_300x250_okdiario and ae-es_nuevasrutas_300x600_okdiario.
  const getCreativeSetKey = (fileName: string) => {
    const base = getFileNameWithoutExtension(fileName)
      .replace(/\d+\s*[x×]\s*\d+/gi, '')
      .replace(/[\s_.-]{2,}/g, '_')
      .replace(/^[\s_.-]+|[\s_.-]+$/g, '');
    return base || fileName;
  };

  const selectDefaultsForSet = (entries: DefaultPlanEntry[], setKey: string, current: Record<string, string>) => {
    const next: Record<string, string> = { ...current };
    entries.forEach((entry) => {
      if (getMatchingDefaultPlacements(entry.size).length === 0) {
        next[entry.size] = '';
        return;
      }
      const fromSet = entry.files.find((f) => f.setKey === setKey);
      if (fromSet) next[entry.size] = fromSet.fileId;
      else if (!(entry.size in next)) next[entry.size] = entry.files.length === 1 ? entry.files[0].fileId : '';
    });
    return next;
  };

  const buildDefaultPlan = async (files: File[], sourceAds: Ad[]) => {
    const defaultAdsBySize = getDefaultAdsBySize(sourceAds);
    const bySize = new Map<string, DefaultPlanEntry>();
    for (const file of files) {
      const { finalSize } = await resolveFileSize(file);
      if (!bySize.has(finalSize)) {
        const matchingIds = new Set(getMatchingDefaultPlacements(finalSize).map((p) => p.id));
        bySize.set(finalSize, {
          size: finalSize, files: [],
          defaultAds: (defaultAdsBySize.get(finalSize) || []).filter((ad) => ad.placementIds.some((id) => matchingIds.has(id))),
          missingPlacements: getMissingDefaultPlacements(finalSize, sourceAds),
        });
      }
      bySize.get(finalSize)!.files.push({ fileId: getFileId(file), name: file.name, setKey: getCreativeSetKey(file.name) });
    }
    const entries = Array.from(bySize.values()).sort((a, b) => a.size.localeCompare(b.size, undefined, { numeric: true }));

    const setSizes = new Map<string, string[]>();
    entries.forEach((entry) => entry.files.forEach((f) => {
      if (!setSizes.has(f.setKey)) setSizes.set(f.setKey, []);
      if (!setSizes.get(f.setKey)!.includes(entry.size)) setSizes.get(f.setKey)!.push(entry.size);
    }));
    const sets = Array.from(setSizes.entries())
      .map(([key, sizes]) => ({ key, sizes }))
      .sort((a, b) => b.sizes.length - a.sizes.length || a.key.localeCompare(b.key));

    const selectedSetKey = sets[0]?.key || '';
    const selection = selectDefaultsForSet(entries, selectedSetKey, {});
    const needsChoice = entries.some((entry) =>
      (entry.files.length > 1 && (entry.defaultAds.length > 0 || (createMissingDefaultAds && entry.missingPlacements.length > 0)))
      || (createMissingDefaultAds && entry.missingPlacements.length > 0)
    );
    return { entries, sets, selection, selectedSetKey, needsChoice };
  };

  const resolveFileSize = async (file: File): Promise<{ sizeFromName: string | null; sizeFromFile: string | null; mismatch: boolean; finalSize: string }> => {
    const sizeFromName = normalizeSize(extractSizeFromName(file.name));
    const sizeFromFile = normalizeSize(await getImageSize(file));
    const mismatch = !!(sizeFromName && sizeFromFile && sizeFromName !== sizeFromFile);
    const finalSize = sizeFromFile || sizeFromName || normalizeSize(selectedSize) || '300x250';
    return { sizeFromName, sizeFromFile, mismatch, finalSize };
  };

  const resolveBatchPlans = async (files: File[], sourceAds: Ad[]) => {
    const adsBySize = getAdsBySize(sourceAds);
    const plans: Array<{
      file: File;
      finalSize: string;
      sizeFromName: string | null;
      sizeFromFile: string | null;
      mismatch: boolean;
      candidateAds: Ad[];
      selectedAdIds: string[];
      assignmentReason: string;
      manualConfirmed: boolean;
    }> = [];

    for (const file of files) {
      const { sizeFromName, sizeFromFile, mismatch, finalSize } = await resolveFileSize(file);
      const adsForSize = adsBySize.get(finalSize) || [];
      const selectableCandidates = adsForSize.filter((ad) => !isDefaultAd(ad));

      let selectedAdIds: string[] = [];
      let assignmentReason = 'no_match';
      let manualConfirmed = true;

      if (selectableCandidates.length === 1) {
        selectedAdIds = [selectableCandidates[0].id];
        assignmentReason = 'auto_single_match';
      } else if (selectableCandidates.length > 1) {
        // Default to all matching Ads selected; the user narrows down in the review modal.
        selectedAdIds = selectableCandidates.map((ad) => ad.id);
        assignmentReason = 'manual_required';
        manualConfirmed = false;
      } else if (adsForSize.length > 0) {
        assignmentReason = 'default_only_unselectable';
      }

      plans.push({
        file,
        finalSize,
        sizeFromName,
        sizeFromFile,
        mismatch,
        candidateAds: adsForSize,
        selectedAdIds,
        assignmentReason,
        manualConfirmed,
      });
    }

    return plans;
  };

  const startBatchUpload = async (plansToRun?: typeof batchPlans) => {
    if (!selectedAdvertiser) return;

    const plans = plansToRun && plansToRun.length > 0 ? plansToRun : batchPlans;
    if (plans.length === 0) return;

    setIsUploadModalOpen(false);
    setManualPlanIndex(null);
    const batchPrefix = namingPrefix;
    const batchSuffix = namingSuffix;
    const dateToken = includeDate ? formatBatchDateToken() : '';
    const siteNamesLabel = campaignSites
      .filter((s) => effectiveSelectedSiteIds.has(s.id))
      .map((s) => s.name)
      .join(', ') || 'N/A';

    setBatchProgress({ current: 0, total: plans.length, status: 'Starting batch upload...' });

    const reportRows: BatchReportRow[] = [];
    const uploadedIdByFileId: Record<string, string> = {};
    const reportRowByFileId: Record<string, BatchReportRow> = {};
    const defaultSelection = defaultSelectionRef.current;

    for (let i = 0; i < plans.length; i++) {
      const plan = plans[i];
      const finalName = buildBatchCreativeName(plan.file.name, batchPrefix, batchSuffix, dateToken);

      setBatchProgress({
        current: i + 1,
        total: plans.length,
        status: `Uploading ${plan.file.name} (${i + 1}/${plans.length})`
      });

      setToast({
        show: true,
        type: 'loading',
        message: `Batch Processing: ${i + 1}/${plans.length}`,
        details: `Uploading ${plan.file.name}...`
      });

      const result = await uploadCreative(plan.file, finalName, selectedFormat, plan.finalSize);
      if (!result.success) {
        reportRows.push({
          fileName: plan.file.name,
          size: plan.finalSize,
          siteNames: siteNamesLabel,
          adName: null,
          status: 'upload_failed',
          detail: result.error || 'Unknown upload error',
          link: null,
        });
        continue;
      }

      if (result.id) uploadedIdByFileId[getFileId(plan.file)] = result.id;

      const creativeLink = result.id
        ? `https://campaignmanager.google.com/trafficking/#/accounts/${accountId}/advertisers/${selectedAdvertiser.id}/creatives/${result.id}`
        : null;

      const adsToAssign = batchAssignmentMode === 'auto'
        ? plan.selectedAdIds
        : batchAssignmentMode === 'single'
          ? (uploadAdId ? [uploadAdId] : [])
          : [];

      if (adsToAssign.length > 0 && result.id) {
        const assignedNames: string[] = [];
        const failedNames: string[] = [];
        for (const adId of adsToAssign) {
          const targetAd = campaignAds.find((ad) => ad.id === adId);
          // Always 'add' in batch: 'replace' per file would leave only the last creative assigned.
          const assignResult = await assignCreativeToAd(result.id, adId, selectedCampaign?.id, 'add');
          if (assignResult.success) {
            assignedNames.push(targetAd?.name || adId);
          } else {
            failedNames.push(`${targetAd?.name || adId} (${assignResult.error || 'Unknown error'})`);
          }
        }
        reportRows.push({
          fileName: plan.file.name,
          size: plan.finalSize,
          siteNames: siteNamesLabel,
          adName: assignedNames.join(', ') || null,
          status: failedNames.length === 0 ? 'assigned' : 'assign_failed',
          detail: failedNames.length === 0
            ? `Uploaded and assigned to: ${assignedNames.join(', ')}.`
            : `Assigned to ${assignedNames.length}/${adsToAssign.length} Ads. Failed: ${failedNames.join('; ')}`,
          link: creativeLink,
        });
      } else if (batchAssignmentMode === 'none') {
        reportRows.push({
          fileName: plan.file.name,
          size: plan.finalSize,
          siteNames: siteNamesLabel,
          adName: null,
          status: 'uploaded_only',
          detail: 'Uploaded without Ad assignment (Upload only mode).',
          link: creativeLink,
        });
      } else if (plan.assignmentReason === 'manual_skipped') {
        reportRows.push({
          fileName: plan.file.name,
          size: plan.finalSize,
          siteNames: siteNamesLabel,
          adName: null,
          status: 'skipped',
          detail: 'Ad assignment skipped by user during manual selection.',
          link: creativeLink,
        });
      } else {
        const detail = plan.assignmentReason === 'default_only_unselectable'
          ? `Only Default Ads matched size ${plan.finalSize}. Default Ads are not selectable.`
          : plan.assignmentReason === 'no_match'
            ? `No compatible Ad found for size ${plan.finalSize} among the selected Sites.`
            : 'No Ad was assigned for this file.';
        reportRows.push({
          fileName: plan.file.name,
          size: plan.finalSize,
          siteNames: siteNamesLabel,
          adName: null,
          status: 'assign_failed',
          detail,
          link: creativeLink,
        });
      }
    }

    // Exactly one report row is pushed per plan, in order, so index i matches plans[i].
    plans.forEach((plan, idx) => { if (reportRows[idx]) reportRowByFileId[getFileId(plan.file)] = reportRows[idx]; });

    if (defaultSelection && selectedCampaign) {
      let freshAds = await fetchAds(selectedCampaign.id);
      const sizesToAssign = (Object.entries(defaultSelection) as Array<[string, string]>).filter(([, fileId]) => !!fileId);
      const totalAssignments = sizesToAssign.length;
      let done = 0;

      for (const [size, fileId] of sizesToAssign) {
        const row = reportRowByFileId[fileId];
        const creativeId = uploadedIdByFileId[fileId];
        if (!row) continue;
        if (!creativeId) {
          row.defaultInfo = { ok: false, text: 'Default no asignado: la subida falló.' };
          continue;
        }
        const matchingPlacements = getMatchingDefaultPlacements(size);
        if (matchingPlacements.length === 0) {
          row.defaultInfo = { ok: false, text: `No hay placements compatibles de ${size} en los Sites seleccionados.` };
          continue;
        }

        const missingBefore = getMissingDefaultPlacements(size, freshAds);
        const failed: string[] = [];
        if (missingBefore.length > 0 && createMissingDefaultAds) {
          setBatchProgress({ current: done, total: Math.max(totalAssignments, 1), status: `Creando Default ${size}` });
          const association = await associateCreativeWithCampaign(creativeId, selectedCampaign.id);
          if (!association.success) failed.push(`Creación: ${association.error || 'error de CM360'}`);
          freshAds = await fetchAds(selectedCampaign.id);
          if (association.success) {
            for (let attempt = 0; attempt < 2 && getMissingDefaultPlacements(size, freshAds).length > 0; attempt++) {
              await new Promise((resolve) => window.setTimeout(resolve, 750));
              freshAds = await fetchAds(selectedCampaign.id);
            }
          }
        }

        const defaultAds = getDefaultAdsBySize(freshAds).get(size) || [];
        for (const ad of defaultAds) {
          done++;
          setBatchProgress({ current: done, total: Math.max(totalAssignments, 1), status: `Default ${size}: ${ad.name}` });
          if (ad.creativeIds.includes(creativeId) &&
            (defaultAssignMode === 'add' || ad.creativeIds.length === 1)) continue;
          const assignResult = await assignCreativeToAd(creativeId, ad.id, selectedCampaign.id, defaultAssignMode);
          if (!assignResult.success) failed.push(`${ad.name} (${assignResult.error || 'error'})`);
        }
        freshAds = await fetchAds(selectedCampaign.id);
        const missingAfter = getMissingDefaultPlacements(size, freshAds);
        if (missingAfter.length > 0) failed.push(`Sin Default Ad: ${missingAfter.map((p) => p.name).join(', ')}`);
        row.defaultInfo = failed.length === 0
          ? { ok: true, text: `${missingBefore.length > 0 ? 'Creado y verificado' : 'Actualizado'} en ${matchingPlacements.length} placement(s) de ${size}.` }
          : { ok: false, text: `Fallos: ${failed.join('; ')}` };
        if (row.defaultInfo.ok && row.status === 'assign_failed' &&
          ['no_match', 'default_only_unselectable'].includes(plans.find((plan) => getFileId(plan.file) === fileId)?.assignmentReason || '')) {
          row.status = 'uploaded_only';
          row.detail = 'Creatividad subida y puesta como Default. No hay Ad estándar compatible en los Sites seleccionados.';
        } else if (!row.defaultInfo.ok && (row.status === 'uploaded_only' || row.status === 'assigned')) {
          row.status = 'assign_failed';
        }
      }

      // Files that competed for a size but were not picked as default.
      const defaultAdsBySize = getDefaultAdsBySize(freshAds);
      plans.forEach((plan) => {
        const row = reportRowByFileId[getFileId(plan.file)];
        if (row && !row.defaultInfo && defaultSelection[plan.finalSize] !== undefined && (defaultAdsBySize.get(plan.finalSize)?.length || 0) > 0) {
          row.defaultInfo = { ok: true, text: 'No elegida como default para este tamaño.' };
        }
      });
    }

    if (batchAssignmentMode === 'auto' && selectedCampaign) {
      let freshAds = await fetchAds(selectedCampaign.id);
      const placementsToCreate = new Map<string, { placement: Placement; fileIds: Set<string>; creativeIds: Set<string> }>();
      const failedCreationFiles = new Set<string>();
      for (const plan of plans) {
        if (plan.assignmentReason === 'manual_skipped') continue;
        const fileId = getFileId(plan.file);
        const creativeId = uploadedIdByFileId[fileId];
        if (!creativeId) continue;
        for (const placement of getMatchingDefaultPlacements(plan.finalSize)) {
          const linked = freshAds.filter((ad) => ad.placementIds.includes(placement.id));
          if (!linked.some(isDefaultAd) || linked.some((ad) => !isDefaultAd(ad))) continue;
          if (!placementsToCreate.has(placement.id)) {
            placementsToCreate.set(placement.id, { placement, fileIds: new Set(), creativeIds: new Set() });
          }
          const target = placementsToCreate.get(placement.id)!;
          target.fileIds.add(fileId);
          target.creativeIds.add(creativeId);
        }
      }

      for (const { placement, fileIds, creativeIds } of placementsToCreate.values()) {
        // Refresh before insertion in case a different action created the Ad meanwhile.
        freshAds = await fetchAds(selectedCampaign.id);
        const existing = freshAds.find((ad) => !isDefaultAd(ad) && ad.placementIds.includes(placement.id));
        setBatchProgress({ current: 0, total: placementsToCreate.size, status: `Creando Ad: ${placement.name}` });
        let adId = existing?.id;
        let creationError = '';
        if (existing) {
          for (const creativeId of creativeIds) {
            if (existing.creativeIds.includes(creativeId)) continue;
            const assigned = await assignCreativeToAd(creativeId, existing.id, selectedCampaign.id, 'add');
            if (!assigned.success) creationError = assigned.error || 'No se pudo asignar la creatividad.';
          }
        } else {
          const created = await createAd({
            campaignId: selectedCampaign.id,
            placementId: placement.id,
            name: placement.name,
            creativeIds: Array.from(creativeIds),
          });
          adId = created.id;
          if (!created.success) creationError = created.error || 'CM360 rechazó la creación del Ad.';
        }
        freshAds = await fetchAds(selectedCampaign.id);
        const verified = adId && freshAds.find((ad) =>
          ad.id === adId && !isDefaultAd(ad) && ad.placementIds.includes(placement.id)
          && Array.from(creativeIds).every((id) => ad.creativeIds.includes(id))
        );
        for (const fileId of fileIds) {
          const row = reportRowByFileId[fileId];
          if (!row) continue;
          if (!creationError && verified) {
            row.adName = [row.adName, existing?.name || placement.name].filter(Boolean).join(', ');
            const hadAssignmentFailure = row.status === 'assign_failed' &&
              !['no_match', 'default_only_unselectable'].includes(plans.find((plan) => getFileId(plan.file) === fileId)?.assignmentReason || '');
            if (!hadAssignmentFailure && !failedCreationFiles.has(fileId)) {
              row.detail = `Ad estándar ${existing ? 'actualizado' : 'creado'} para ${placement.name} y creatividad asignada.`;
              if (row.defaultInfo?.ok !== false) row.status = 'assigned';
            } else {
              row.detail += ` Ad estándar ${existing ? 'actualizado' : 'creado'} para ${placement.name}.`;
            }
          } else {
            failedCreationFiles.add(fileId);
            row.status = 'assign_failed';
            row.detail += ` No se pudo completar el Ad de ${placement.name}: ${creationError || 'CM360 no confirmó el Ad y sus creatividades.'}`;
          }
        }
      }
    }
    defaultSelectionRef.current = null;

    setBatchProgress(null);
    setPendingFiles([]);
    setBatchPlans([]);
    setToast({ show: false, type: 'loading', message: '' });
    setBatchReport(reportRows);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, isBatch: boolean = false) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || !selectedAdvertiser) return;

    setBatchPlans([]);
    setManualPlanIndex(null);
    setApplyManualSelectionToSameSize(true);
    setBatchReport(null);
    defaultSelectionRef.current = null;
    setDefaultChoice(null);

    if (isBatch || files.length > 1) {
      setPendingFiles(files);
      setCustomName('Batch_Upload');
      setSelectedFormat('Display');
      setSelectedSize(CREATIVE_SPECS['Display'][0]);
      setNamingPrefix('');
      setNamingSuffix('');
      setSelectedSiteIds(null);
      setUploadAdId('');
      setUploadAssignMode('add');
      setBatchAssignmentMode('auto');
      setIsUploadModalOpen(true);
      if (selectedCampaign) {
        fetchPlacements(selectedCampaign.id);
        fetchSites();
      }
    } else {
      const file = files[0];
      setPendingFile(file);
      setPendingFiles([]);
      setCustomName(file.name.split('.')[0]);
      
      const initialFormat = file.type.startsWith('video/') ? 'Video' : 'Display';
      setSelectedFormat(initialFormat);
      setSelectedTech((NAMING_TAXONOMY.Tech[0] || 'dv360').toUpperCase());
      
      // Auto-detect image dimensions
      if (file.type.startsWith('image/')) {
        const img = new Image();
        img.onload = () => {
          const detectedSize = `${img.width}x${img.height}`;
          setSelectedSize(detectedSize);
          URL.revokeObjectURL(img.src);
        };
        img.src = URL.createObjectURL(file);
      } else {
        setSelectedSize(CREATIVE_SPECS[initialFormat][0]);
      }
      setUploadAdId('');
      setUploadAssignMode('add');
      
      setIsUploadModalOpen(true);
    }

    if (selectedCampaign) {
      fetchAds(selectedCampaign.id);
    }
    
    // Reset input so the same file can be selected again if needed
    e.target.value = '';
    setIsNewMenuOpen(false);
  };

  const confirmUpload = async () => {
    if ((!pendingFile && pendingFiles.length === 0) || !selectedAdvertiser) return;

    const isBatch = pendingFiles.length > 0;
    const assignmentRequiresCampaign = isBatch ? batchAssignmentMode !== 'none' : !!uploadAdId;

    if (assignmentRequiresCampaign && !selectedCampaign) {
      setToast({
        show: true,
        type: 'error',
        message: 'Campaign required',
        details: 'Select a campaign before assigning creatives to an Ad.'
      });
      return;
    }

    if (uploadAdId && !campaignAds.some((ad) => ad.id === uploadAdId)) {
      setToast({
        show: true,
        type: 'error',
        message: 'Invalid Ad selection',
        details: 'The selected Ad is not available for the active campaign. Refresh Ads and retry.'
      });
      return;
    }

    if (uploadAdId && campaignAds.some((ad) => ad.id === uploadAdId && isDefaultAd(ad))) {
      setToast({
        show: true,
        type: 'error',
        message: 'Default Ad cannot be selected',
        details: 'Default Ads are shown in gray and are not eligible for direct assignment. Choose another Ad.'
      });
      return;
    }

    if (!isBatch && uploadAdId && uploadAssignMode === 'replace') {
      const confirmed = window.confirm('Replace mode will overwrite current creative assignments in the selected Ad. Continue?');
      if (!confirmed) return;
    }

    if (isBatch && batchAssignmentMode === 'single' && !uploadAdId) {
      setToast({
        show: true,
        type: 'error',
        message: 'Ad required',
        details: 'Select a target Ad for "Assign all to one Ad" mode.'
      });
      return;
    }

    if (pendingFiles.length > 0) {
      const latestAds = selectedCampaign ? await fetchAds(selectedCampaign.id) : [];
      if (assignToDefaultAds && selectedCampaign && defaultSelectionRef.current === null) {
        const plan = await buildDefaultPlan(pendingFiles, latestAds);
        if (plan.needsChoice) {
          setDefaultChoice({ entries: plan.entries, sets: plan.sets, selection: plan.selection, selectedSetKey: plan.selectedSetKey });
          return;
        }
        defaultSelectionRef.current = plan.selection;
      }

      if (batchAssignmentMode === 'auto') {
        const plans = await resolveBatchPlans(pendingFiles, latestAds);
        setBatchPlans(plans);
        const firstManualIndex = plans.findIndex((plan) => !plan.manualConfirmed);

        if (firstManualIndex >= 0) {
          setManualPlanIndex(firstManualIndex);
          return;
        }

        await startBatchUpload(plans);
      } else if (batchAssignmentMode === 'single') {
        const plans = await Promise.all(pendingFiles.map(async (file) => {
          const { sizeFromName, sizeFromFile, mismatch, finalSize } = await resolveFileSize(file);
          return {
            file,
            finalSize,
            sizeFromName,
            sizeFromFile,
            mismatch,
            candidateAds: [],
            selectedAdIds: uploadAdId ? [uploadAdId] : [],
            assignmentReason: uploadAdId ? 'manual_selected_ad' : 'no_assignment',
            manualConfirmed: true,
          };
        }));
        await startBatchUpload(plans);
      } else {
        const plans = await Promise.all(pendingFiles.map(async (file) => {
          const { sizeFromName, sizeFromFile, mismatch, finalSize } = await resolveFileSize(file);
          return {
            file,
            finalSize,
            sizeFromName,
            sizeFromFile,
            mismatch,
            candidateAds: [],
            selectedAdIds: [],
            assignmentReason: 'no_assignment',
            manualConfirmed: true,
          };
        }));
        await startBatchUpload(plans);
      }
    } else if (pendingFile) {
      // Single Upload Logic
      setIsUploadModalOpen(false);
      const campaignToken = selectedCampaign ? selectedCampaign.name.substring(0, 10) : '';
      const techToken = (selectedTech || 'DV360').trim().toUpperCase();
      const finalName = joinNameTokens([
        campaignToken,
        customName,
        techToken,
        selectedFormat,
        selectedSize.replace(/\s+/g, '_')
      ]);

      setToast({
        show: true,
        type: 'loading',
        message: 'Uploading creative to CM360...',
        details: `Processing ${finalName} and registering asset.`
      });

      const result = await uploadCreative(pendingFile, finalName, selectedFormat, selectedSize);
      
      if (result.success) {
        let adAssignmentError = '';
        let adAssignmentSuccess = '';
        if (uploadAdId && result.id) {
          const assignResult = await assignCreativeToAd(result.id, uploadAdId, selectedCampaign?.id, uploadAssignMode);
          if (!assignResult.success) {
            adAssignmentError = assignResult.error || 'Could not assign creative to selected Ad';
          } else {
            const targetAd = campaignAds.find((ad) => ad.id === uploadAdId);
            adAssignmentSuccess = targetAd ? `Assigned to Ad: ${targetAd.name}.` : 'Assigned to selected Ad.';
          }
        }

        const baseUrl = `https://campaignmanager.google.com/trafficking/#/accounts/${accountId}`;
        const creativePath = `/advertisers/${selectedAdvertiser.id}/creatives/${result.id}`;
        const verifyLink = `${baseUrl}${creativePath}`;
        
        setToast({
          show: true,
          type: adAssignmentError ? 'error' : 'success',
          message: adAssignmentError ? 'Upload succeeded, assignment failed' : 'Upload Successful!',
          details: adAssignmentError || `${adAssignmentSuccess} The creative has been registered and is now available in Campaign Manager.`,
          link: verifyLink
        });
      } else {
        const errorCode = result.error?.match(/\d+/)?.[0] || (result.error === 'Network error' ? 'Network error' : 'default');
        const mappedError = CM360_ERROR_MAPPING[errorCode] || CM360_ERROR_MAPPING['default'];

        setToast({
          show: true,
          type: 'error',
          message: mappedError.title,
          details: `${mappedError.description} (Original: ${result.error})`
        });
      }
      setPendingFile(null);
    }
  };

  const handleToggleManualAd = (adId: string) => {
    if (manualPlanIndex === null) return;
    setBatchPlans((prev) => prev.map((plan, idx) => {
      if (idx !== manualPlanIndex) return plan;
      const isSelected = plan.selectedAdIds.includes(adId);
      return {
        ...plan,
        selectedAdIds: isSelected
          ? plan.selectedAdIds.filter((id) => id !== adId)
          : [...plan.selectedAdIds, adId],
      };
    }));
  };

  const filterManualAds = (candidateAds: Ad[]) => {
    const query = manualAdSearch.trim().toLowerCase();
    return candidateAds.filter((ad) =>
      !query || ad.name.toLowerCase().includes(query) || ad.id.toLowerCase().includes(query)
    );
  };

  const handleSelectAllVisibleManualAds = () => {
    if (manualPlanIndex === null) return;
    setBatchPlans((prev) => prev.map((plan, idx) => {
      if (idx !== manualPlanIndex) return plan;
      const visibleIds = filterManualAds(plan.candidateAds)
        .filter((ad) => !isDefaultAd(ad))
        .map((ad) => ad.id);
      return { ...plan, selectedAdIds: Array.from(new Set([...plan.selectedAdIds, ...visibleIds])) };
    }));
  };

  const handleClearVisibleManualAds = () => {
    if (manualPlanIndex === null) return;
    setBatchPlans((prev) => prev.map((plan, idx) => {
      if (idx !== manualPlanIndex) return plan;
      const visibleIds = new Set(filterManualAds(plan.candidateAds).map((ad) => ad.id));
      return { ...plan, selectedAdIds: plan.selectedAdIds.filter((id) => !visibleIds.has(id)) };
    }));
  };

  useEffect(() => {
    setManualAdSearch('');
  }, [manualPlanIndex]);

  const advanceManualFlow = (updatedPlans: typeof batchPlans) => {
    const nextManual = updatedPlans.findIndex((plan) => !plan.manualConfirmed);
    if (nextManual >= 0) {
      setManualPlanIndex(nextManual);
      return;
    }
    setManualPlanIndex(null);
    startBatchUpload(updatedPlans);
  };

  const handleManualConfirm = () => {
    if (manualPlanIndex === null) return;

    const currentPlan = batchPlans[manualPlanIndex];
    const confirmedAdIds = currentPlan.selectedAdIds;

    const updatedPlans = batchPlans.map((plan, idx) => {
      const shouldApplyToCurrent = idx === manualPlanIndex;
      const shouldApplyToSameSize = applyManualSelectionToSameSize
        && idx > manualPlanIndex
        && !plan.manualConfirmed
        && plan.finalSize === currentPlan.finalSize;

      if (!shouldApplyToCurrent && !shouldApplyToSameSize) return plan;

      return {
        ...plan,
        selectedAdIds: shouldApplyToCurrent
          ? confirmedAdIds
          : confirmedAdIds.filter((adId) => plan.candidateAds.some((ad) => ad.id === adId)),
        assignmentReason: confirmedAdIds.length === 0
          ? 'manual_skipped'
          : (shouldApplyToCurrent ? 'manual_selected_match' : 'manual_selected_match_by_size'),
        manualConfirmed: true,
      };
    });

    setBatchPlans(updatedPlans);
    advanceManualFlow(updatedPlans);
  };

  const handleManualSkipFile = () => {
    if (manualPlanIndex === null) return;

    const updatedPlans = batchPlans.map((plan, idx) => (
      idx === manualPlanIndex
        ? { ...plan, selectedAdIds: [], assignmentReason: 'manual_skipped', manualConfirmed: true }
        : plan
    ));

    setBatchPlans(updatedPlans);
    advanceManualFlow(updatedPlans);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRefresh = async () => {
    setLoading(true);
    if (appliedCampaignIds.size > 0) {
      await handleLoadFilters();
    } else if (isGlobalSearchActive) {
      await fetchAllCreatives();
    } else if (selectedAdvertiser) {
      await fetchCreatives();
    }
    setLoading(false);
  };

  const handleAssign = async () => {
    if (!creativeToAssign || !destAdvertiserId) return;
    setIsAssigning(true);
    setToast({
      show: true,
      type: 'loading',
      message: 'Copying creative...',
      details: `Assigning ${creativeToAssign.name} to new advertiser.`
    });

    const result = await copyCreative(creativeToAssign.id, destAdvertiserId);
    setIsAssigning(false);
    setActiveModal(null);

    if (result.success) {
      setToast({
        show: true,
        type: 'success',
        message: 'Creative Assigned!',
        details: 'The creative has been successfully copied to the destination advertiser.',
        link: `https://campaignmanager.google.com/trafficking/#/accounts/${accountId}/advertisers/${destAdvertiserId}/creatives/${result.id}`
      });
    } else {
      setToast({
        show: true,
        type: 'error',
        message: 'Assignment Failed',
        details: result.error
      });
    }
  };

  const handleAssignToPlacement = async () => {
    if (!creativeToAssign || !destPlacementId || !destCampaignId) return;
    setIsAssigning(true);
    setToast({
      show: true,
      type: 'loading',
      message: 'Creating Ad...',
      details: `Linking ${creativeToAssign.name} to placement.`
    });

    const result = await assignCreativeToPlacement(creativeToAssign.id, destPlacementId, destCampaignId);
    setIsAssigning(false);
    setActiveModal(null);

    if (result.success) {
      setToast({
        show: true,
        type: 'success',
        message: 'Ad Created!',
        details: 'The creative has been linked to the placement via a new Ad.',
        link: `https://campaignmanager.google.com/trafficking/#/accounts/${accountId}/campaigns/${destCampaignId}/explorer/ads/${result.id}`
      });
    } else {
      setToast({
        show: true,
        type: 'error',
        message: 'Assignment Failed',
        details: result.error
      });
    }
  };

  useEffect(() => {
    if (isGlobalSearchActive && !selectedAdvertiser) {
      fetchersRef.current.fetchAllCreatives();
    }
  }, [isGlobalSearchActive, selectedAdvertiser?.id, advertisers.length, accessToken, profileId]);

  useEffect(() => {
    if (selectedAdvertiser) {
      fetchersRef.current.fetchLandingPages(selectedAdvertiser.id);
    }
  }, [selectedAdvertiser?.id, accessToken, profileId]);

  // Keep campaign Ads loaded so the Placement/Ads filters (which relate Creatives to
  // Placements indirectly, via Ad.creativeIds + Ad.placementIds) have data to work with.
  useEffect(() => {
    if (selectedCampaign && !isGlobalSearchActive) {
      fetchersRef.current.fetchAds(selectedCampaign.id);
    }
  }, [selectedCampaign?.id, isGlobalSearchActive, accessToken, profileId]);

  // The filter bar's Campaign select defaults to the sidebar's current campaign, but can be
  // changed independently. Whenever it changes, load its Ads + Placements so the Ads and
  // Placements dropdowns have real options to pick from.
  useEffect(() => {
    setFilterCampaignIds(new Set(selectedCampaign?.id ? [selectedCampaign.id] : []));
  }, [selectedCampaign?.id]);

  useEffect(() => {
    if (filterCampaignIdList.length > 0 && !isGlobalSearchActive) {
      filterCampaignIdList.forEach((campaignId) => {
        fetchersRef.current.fetchPlacements(campaignId);
        fetchersRef.current.fetchAds(campaignId);
      });
    }
  }, [filterCampaignIdsKey, isGlobalSearchActive, accessToken, profileId]);

  useEffect(() => {
    setSelectedAdIds(new Set());
    setAppliedAdIds(new Set());
    setSelectedSiteFilterIds(new Set());
    setAppliedSiteFilterIds(new Set());
    setSelectedPlacementIds(new Set());
    setAppliedPlacementIds(new Set());
    setAppliedCampaignIds(new Set());
    setAppliedCreativeIds(null);
    setFilterLoadedCreatives([]);
    setSelectedCreativeIds(new Set());
  }, [filterCampaignIdsKey, isGlobalSearchActive]);

  // Keep the exact creative IDs resolved by the last completed filter load. Deriving them
  // from shared `ads` state races with other campaign fetches and can leave the table empty.
  const filterResolvedCreativeIds = appliedCreativeIds;

  // With filters loaded, a creative's assignments (badge, count and Unassign) are only the
  // ones in the filtered Ads; CM360 also returns its Ads in other sites and campaigns.
  const assignedAdIdsInScope = (creativeId: string): string[] => {
    const adIds = assignmentAdIdsByCreative[creativeId] || [];
    return filterResolvedCreativeIds ? adIds.filter((adId) => filterScopeAdIds.has(String(adId))) : adIds;
  };

  const creativesForDisplay = React.useMemo(() => {
    const byId = new Map(creatives.map((creative) => [String(creative.id), creative]));
    filterLoadedCreatives.forEach((creative) => byId.set(String(creative.id), creative));
    return Array.from(byId.values());
  }, [creatives, filterLoadedCreatives]);

  const assignmentCreativeIdsKey = React.useMemo(
    () => creativesForDisplay.map((creative) => String(creative.id)).sort().join(','),
    [creativesForDisplay]
  );

  useEffect(() => {
    if (!accessToken || !profileId || !assignmentCreativeIdsKey) {
      setAssignmentAdIdsByCreative({});
      setIsLoadingAssignments(false);
      return;
    }

    let cancelled = false;
    const creativeIds = assignmentCreativeIdsKey.split(',');

    const loadAssignmentStatuses = async () => {
      setIsLoadingAssignments(true);
      const nextAssignments: Record<string, string[]> = Object.fromEntries(creativeIds.map((id) => [id, []]));

      try {
        for (let offset = 0; offset < creativeIds.length; offset += 25) {
          const batchIds = creativeIds.slice(offset, offset + 25);
          let pageToken: string | undefined;

          do {
            const params = new URLSearchParams({ maxResults: '1000' });
            batchIds.forEach((id) => params.append('creativeIds', id));
            if (pageToken) params.set('pageToken', pageToken);

            const response = await fetch(`/api/cm360/userprofiles/${profileId}/ads?${params.toString()}`, {
              headers: { Authorization: `Bearer ${accessToken}` }
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data?.error?.message || `Could not load creative assignments (${response.status})`);

            (data.ads || []).forEach((ad: any) => {
              const assignments = ad.creativeRotation?.creativeAssignments || ad.creativeAssignments || [];
              assignments.forEach((assignment: any) => {
                const creativeId = String(assignment.creativeId || '');
                if (!(creativeId in nextAssignments)) return;
                if (!nextAssignments[creativeId].includes(String(ad.id))) nextAssignments[creativeId].push(String(ad.id));
              });
            });
            pageToken = data.nextPageToken;
          } while (pageToken);
        }

        if (!cancelled) setAssignmentAdIdsByCreative(nextAssignments);
      } catch (error) {
        console.error('Load creative assignment statuses error:', error);
        if (!cancelled) {
          ads.forEach((ad) => ad.creativeIds.forEach((creativeId) => {
            const id = String(creativeId);
            if (id in nextAssignments && !nextAssignments[id].includes(ad.id)) nextAssignments[id].push(ad.id);
          }));
          setAssignmentAdIdsByCreative(nextAssignments);
        }
      } finally {
        if (!cancelled) setIsLoadingAssignments(false);
      }
    };

    loadAssignmentStatuses();
    return () => { cancelled = true; };
  }, [accessToken, profileId, assignmentCreativeIdsKey]);

  const displayCreatives = creativesForDisplay.map((c) => ({
    ...c,
    ...(creativesDrafts[c.id] || {}),
    isDraft: !!creativesDrafts[c.id],
  }));

  const filteredCreatives = displayCreatives.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase());
    // If global search is active, we ignore the campaign and placement filters
    if (isGlobalSearchActive) return matchesSearch;

    // A loaded Campaign/Ads/Placements filter is authoritative (real Ad-derived relationship)
    // and replaces the weak campaign-name heuristic below, which can otherwise produce false
    // negatives for creatives that don't follow that naming convention.
    if (filterResolvedCreativeIds) {
      return matchesSearch && filterResolvedCreativeIds.has(c.id);
    }

    const matchesCampaign = !selectedCampaign || c.name.toLowerCase().includes(selectedCampaign.name.substring(0, 5).toLowerCase());
    return matchesSearch && matchesCampaign;
  });

  const togglePlacementFilter = (placementId: string) => {
    const next = new Set(selectedPlacementIds);
    if (next.has(placementId)) next.delete(placementId); else next.add(placementId);
    setSelectedPlacementIds(next);
    const validAdIds = new Set(filterCampaignAdsWithCreatives
      .filter((ad) =>
        (selectedSiteFilterIds.size === 0 || ad.placementIds.some((id) =>
          filterCampaignPlacements.some((placement) => placement.id === id && selectedSiteFilterIds.has(placement.siteId))
        )) && (next.size === 0 || ad.placementIds.some((id) => next.has(id)))
      )
      .map((ad) => ad.id));
    setSelectedAdIds((prev) => new Set(Array.from(prev).filter((id) => validAdIds.has(id))));
  };

  const toggleSiteFilter = (siteId: string) => {
    const next = new Set(selectedSiteFilterIds);
    if (next.has(siteId)) next.delete(siteId); else next.add(siteId);
    setSelectedSiteFilterIds(next);
    const validPlacementIds = new Set(filterCampaignPlacements
      .filter((placement) => next.size === 0 || next.has(placement.siteId))
      .map((placement) => placement.id));
    setSelectedPlacementIds((prev) => new Set(Array.from(prev).filter((id) => validPlacementIds.has(id))));
    const validAdIds = new Set(filterCampaignAdsWithCreatives
      .filter((ad) => ad.placementIds.some((id) => validPlacementIds.has(id)))
      .map((ad) => ad.id));
    setSelectedAdIds((prev) => new Set(Array.from(prev).filter((id) => validAdIds.has(id))));
  };

  const toggleAdFilter = (adId: string) => {
    const next = new Set(selectedAdIds);
    if (next.has(adId)) next.delete(adId); else next.add(adId);
    setSelectedAdIds(next);
  };

  const handleTogglePlacementDropdown = () => {
    setIsPlacementFilterOpen((prev) => {
      const next = !prev;
      if (next) {
        // Opening: reflect whatever is currently applied, not stale pending checks.
        setSelectedPlacementIds(new Set(appliedPlacementIds));
        const validAdIds = new Set(filterCampaignAdsWithCreatives
          .filter((ad) =>
            (appliedSiteFilterIds.size === 0 || ad.placementIds.some((id) =>
              filterCampaignPlacements.some((placement) => placement.id === id && appliedSiteFilterIds.has(placement.siteId))
            )) && (appliedPlacementIds.size === 0 || ad.placementIds.some((id) => appliedPlacementIds.has(id)))
          )
          .map((ad) => ad.id));
        setSelectedAdIds((prev) => new Set(Array.from(prev).filter((id) => validAdIds.has(id))));
      }
      return next;
    });
  };

  const handleToggleAdDropdown = () => {
    setIsAdFilterOpen((prev) => {
      const next = !prev;
      if (next) {
        const validAdIds = new Set(filterableCampaignAds.map((ad) => ad.id));
        setSelectedAdIds(new Set(Array.from(appliedAdIds).filter((id) => validAdIds.has(id))));
      }
      return next;
    });
  };

  // Single entry point for the Campaign/Site/Placement/Ads filter bar. Fetches fresh Ads for the
  // chosen campaign directly from CM360, resolves the exact creativeIds implied by the
  // Ads/Placements narrowing, then fetches those specific creatives (fetchCreativesByIds) so
  // they're guaranteed to be present regardless of the generic per-advertiser 100-result cap.
  const handleLoadFilters = async () => {
    const campaignIds = new Set(filterCampaignIds);
    const adIds = new Set(selectedAdIds);
    const placementIds = new Set(selectedPlacementIds);

    setIsPlacementFilterOpen(false);
    setIsAdFilterOpen(false);

    if (campaignIds.size === 0) {
      setToast({ show: true, type: 'error', message: 'Selecciona una campaña', details: 'Elige una campaña antes de cargar creatividades.' });
      return;
    }

    setAppliedCampaignIds(campaignIds);
    setAppliedAdIds(adIds);
    const siteIds = new Set(selectedSiteFilterIds);
    setAppliedSiteFilterIds(siteIds);
    setAppliedPlacementIds(placementIds);
    setAppliedCreativeIds(new Set());
    setFilterLoadedCreatives([]);
    setSelectedCreativeIds(new Set());

    setIsLoadingPlacementCreatives(true);
    try {
      const freshAds = (await Promise.all(Array.from(campaignIds, (campaignId) => fetchAds(campaignId)))).flat();
      const sitePlacementIds = siteIds.size > 0
        ? new Set(filterCampaignPlacements.filter((placement) => siteIds.has(placement.siteId)).map((placement) => placement.id))
        : new Set<string>();
      const relevantAds = freshAds.filter((ad) =>
        (adIds.size === 0 || adIds.has(ad.id)) &&
        (siteIds.size === 0 || ad.placementIds.some((pid) => sitePlacementIds.has(pid))) &&
        (placementIds.size === 0 || ad.placementIds.some((pid) => placementIds.has(pid)))
      );
      const creativeIds = Array.from(new Set(relevantAds.flatMap((ad) => ad.creativeIds)));
      setFilterScopeAdIds(new Set(relevantAds.map((ad) => String(ad.id))));
      setFilterScopePlacementIds(siteIds.size > 0 || placementIds.size > 0
        ? new Set(filterCampaignPlacements
          .filter((p) => (siteIds.size === 0 || siteIds.has(p.siteId)) && (placementIds.size === 0 || placementIds.has(p.id)))
          .map((p) => String(p.id)))
        : null);

      if (creativeIds.length > 0) {
        const fetchedCreatives = await fetchCreativesByIds(creativeIds);
        const loadedIds = new Set(fetchedCreatives.map((creative) => String(creative.id)));
        setFilterLoadedCreatives(fetchedCreatives);
        setAppliedCreativeIds(loadedIds);

        if (loadedIds.size === creativeIds.length) {
          setToast({
            show: true,
            type: 'success',
            message: `${loadedIds.size} creatividades cargadas`,
            details: `${relevantAds.length} Ad(s) coinciden con el filtro seleccionado.`,
          });
        } else {
          setToast({
            show: true,
            type: 'error',
            message: loadedIds.size > 0
              ? `Solo se pudieron cargar ${loadedIds.size} de ${creativeIds.length} creatividades`
              : 'Los Ads coinciden, pero CM360 no devolvió sus creatividades',
            details: `${relevantAds.length} Ad(s) coinciden. IDs de creatividad solicitados: ${creativeIds.join(', ')}.`,
          });
        }
      } else {
        setFilterLoadedCreatives([]);
        setAppliedCreativeIds(new Set());
        setToast({
          show: true,
          type: 'error',
          message: 'Sin creatividades para este filtro',
          details: relevantAds.length > 0
            ? `${relevantAds.length} Ad(s) coinciden, pero ninguno tiene creatividades asignadas todavía.`
            : 'Ningún Ad de esta campaña coincide con los Ads/Placements seleccionados.',
        });
      }
    } finally {
      setIsLoadingPlacementCreatives(false);
    }
  };

  const handleClearFilters = () => {
    setSelectedAdIds(new Set());
    setAppliedAdIds(new Set());
    setSelectedSiteFilterIds(new Set());
    setAppliedSiteFilterIds(new Set());
    setSelectedPlacementIds(new Set());
    setAppliedPlacementIds(new Set());
    setAppliedCampaignIds(new Set());
    setAppliedCreativeIds(null);
    setFilterLoadedCreatives([]);
  };

  const toggleCreativeSelection = (id: string) => {
    setSelectedCreativeIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAllCreatives = () => {
    setSelectedCreativeIds((prev) => {
      if (filteredCreatives.length > 0 && filteredCreatives.every((c) => prev.has(c.id))) {
        return new Set();
      }
      return new Set(filteredCreatives.map((c) => c.id));
    });
  };

  const handleUnassignSelectedCreatives = async () => {
    const creativeIds = (Array.from(selectedCreativeIds) as string[]).filter((id) => assignedAdIdsInScope(id).length > 0);
    if (creativeIds.length === 0 || isUnassigningCreatives) return;
    const assignmentCount = creativeIds.reduce((total, id) => total + assignedAdIdsInScope(id).length, 0);
    const scopeNote = filterResolvedCreativeIds
      ? '\n\nOnly the Ads matching the loaded filters (campaign / site / placements / ads) are changed.'
      : '\n\nNo filters loaded: the creatives are removed from ALL their Ads in CM360.';
    if (!window.confirm(`Unassign ${creativeIds.length} creative(s) from ${assignmentCount} Ad assignment(s)?${scopeNote}`)) return;

    setIsUnassigningCreatives(true);
    setToast({ show: true, type: 'loading', message: `Unassigning ${creativeIds.length} creative(s)...` });

    const nextAssignments: Record<string, string[]> = Object.fromEntries(
      Object.entries(assignmentAdIdsByCreative as Record<string, string[]>).map(([id, adIds]) => [id, [...adIds]])
    );
    const failedCreativeIds = new Set<string>();
    let removedAssignments = 0;
    let lastError = '';

    // One GET + PATCH per Ad (removing all its selected creatives at once), several Ads in parallel.
    // Each Ad is written by a single task, so parallel writes never overwrite each other.
    const creativesByAd = new Map<string, string[]>();
    for (const creativeId of creativeIds) {
      for (const adId of assignedAdIdsInScope(creativeId)) {
        creativesByAd.set(adId, [...(creativesByAd.get(adId) || []), creativeId]);
      }
    }
    const adQueue = [...creativesByAd.entries()];
    const totalAds = adQueue.length;
    let doneAds = 0;
    const UNASSIGN_CONCURRENCY = 5;
    // Ads shared with placements outside the filter: placements detached / Ads left untouched.
    const detachedAdIds = new Set<string>();
    let detachedPlacements = 0;
    const skippedAds: string[] = [];
    const scopePlacementIds = filterResolvedCreativeIds ? filterScopePlacementIds ?? undefined : undefined;

    const worker = async () => {
      for (let next = adQueue.shift(); next; next = adQueue.shift()) {
        const [adId, adCreativeIds] = next;
        const result = await unassignCreativesFromAd(adCreativeIds, adId, undefined, false, scopePlacementIds);
        if (result.success && result.detachedPlacements) {
          // The creatives stay in the Ad for its other placements; the Ad just leaves the filter.
          detachedAdIds.add(adId);
          detachedPlacements += result.detachedPlacements;
          removedAssignments += adCreativeIds.length;
        } else if (result.success) {
          for (const creativeId of adCreativeIds) {
            nextAssignments[creativeId] = nextAssignments[creativeId].filter((id) => id !== adId);
          }
          removedAssignments += adCreativeIds.length;
        } else if (result.skipped) {
          adCreativeIds.forEach((id) => failedCreativeIds.add(id));
          skippedAds.push(result.error || adId);
        } else {
          adCreativeIds.forEach((id) => failedCreativeIds.add(id));
          lastError = result.error || 'CM360 rejected an unassignment.';
        }
        doneAds++;
        setToast({ show: true, type: 'loading', message: `Unassigning ${creativeIds.length} creative(s)... ${doneAds}/${totalAds} Ads` });
      }
    };
    await Promise.all(Array.from({ length: Math.min(UNASSIGN_CONCURRENCY, totalAds) }, worker));

    setAssignmentAdIdsByCreative(nextAssignments);
    if (detachedAdIds.size > 0) {
      setFilterScopeAdIds((prev) => new Set(Array.from(prev).filter((id: string) => !detachedAdIds.has(id))));
    }
    setSelectedCreativeIds(failedCreativeIds);
    setIsUnassigningCreatives(false);

    const detachedNote = detachedAdIds.size > 0
      ? ` ${detachedAdIds.size} Ad(s) also serve placements outside the filter: only their ${detachedPlacements} filtered placement(s) were taken out of the Ad, the rest keep the creative.`
      : '';
    if (failedCreativeIds.size === 0) {
      setToast({
        show: true,
        type: 'success',
        message: `${creativeIds.length} creative(s) unassigned`,
        details: `${removedAssignments} Ad assignment(s) removed from CM360.${detachedNote}`
      });
    } else {
      setToast({
        show: true,
        type: 'error',
        message: `Unassigned with ${failedCreativeIds.size} failure(s)`,
        details: [lastError, ...skippedAds].filter(Boolean).join(' ') + detachedNote
      });
    }
  };

  const getIcon = (type: string) => {
    if (type.includes('HTML5') || type.includes('RICH_MEDIA')) return <FileCode className="w-5 h-5 text-amber-500" />;
    if (type.includes('VIDEO')) return <Video className="w-5 h-5 text-rose-500" />;
    return <ImageIcon className="w-5 h-5 text-blue-500" />;
  };

  const getScaledPreviewSize = (size: string, compact: boolean) => {
    const parsed = normalizeSize(size);
    const [rawWidth, rawHeight] = parsed ? parsed.split('x').map((value) => parseInt(value, 10)) : [300, 250];
    const width = Number.isFinite(rawWidth) && rawWidth > 0 ? rawWidth : 300;
    const height = Number.isFinite(rawHeight) && rawHeight > 0 ? rawHeight : 250;

    const maxWidth = compact ? 30 : 170;
    const maxHeight = compact ? 22 : 120;
    const minWidth = compact ? 8 : 24;
    const minHeight = compact ? 8 : 20;
    const scale = Math.min(maxWidth / width, maxHeight / height);

    return {
      width: Math.max(minWidth, Math.round(width * scale)),
      height: Math.max(minHeight, Math.round(height * scale)),
      label: `${width}x${height}`,
    };
  };

  const renderCreativePlaceholder = (creative: Creative, compact = false) => {
    const label = creative.type?.replace(/_/g, ' ') || 'CREATIVE';
    const previewSize = getScaledPreviewSize(creative.size, compact);

    return (
      <div className={`w-full h-full rounded-lg border border-blue-500/30 bg-gradient-to-br from-blue-600/20 via-slate-900 to-slate-950 flex flex-col items-center justify-center gap-2 ${compact ? 'px-2 py-1' : 'px-3 py-2'}`}>
        <div
          className="rounded-sm border border-blue-300/80 bg-blue-400/10 shadow-[0_0_0_1px_rgba(59,130,246,0.15)]"
          style={{ width: `${previewSize.width}px`, height: `${previewSize.height}px` }}
        />
        <div className="text-center leading-tight">
          <p className={`font-bold uppercase tracking-wider text-blue-200 ${compact ? 'text-[8px]' : 'text-[10px]'}`}>{label}</p>
          <p className={`text-blue-400 font-mono ${compact ? 'text-[8px]' : 'text-[10px]'}`}>{previewSize.label}</p>
        </div>
      </div>
    );
  };

  const visibleCampaigns = campaigns.filter((campaign) => campaign.name.toLowerCase().includes(campaignFilterSearch.toLowerCase()));
  const visibleFilterSites = filterCampaignSitesWithCreatives.filter((site) => site.name.toLowerCase().includes(siteFilterSearch.toLowerCase()));
  const visibleFilterPlacements = filterCampaignPlacementsWithCreatives.filter((placement) => placement.name.toLowerCase().includes(placementFilterSearch.toLowerCase()));
  const visibleFilterAds = filterableCampaignAds.filter((ad) => ad.name.toLowerCase().includes(adFilterSearch.toLowerCase()));
  const selectedAssignedCreativeCount = Array.from(selectedCreativeIds)
    .filter((id) => assignedAdIdsInScope(id as string).length > 0).length;

  return (
    <div className="view-root flex-1 flex flex-col h-full bg-slate-950/40">
      {/* Toolbar */}
      <div className="view-toolbar p-4 border-b border-slate-800 flex items-center flex-wrap justify-between gap-3 bg-slate-900/50 backdrop-blur-sm relative z-20">
        <div className={`flex-1 max-w-md relative transition-all duration-300 ${isGlobalSearchActive ? 'ring-2 ring-blue-500/50 rounded-lg' : ''}`}>
          <Search className={`absolute left-3 top-2.5 w-4 h-4 ${isGlobalSearchActive ? 'text-blue-400' : 'text-slate-500'}`} />
          <input 
            type="text" 
            placeholder={isGlobalSearchActive ? "Searching in ALL advertiser creatives..." : "Search creatives in this advertiser..."}
            className={`w-full bg-slate-950 border rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none transition-all placeholder:text-slate-600 ${
              isGlobalSearchActive ? 'border-blue-500/50 text-blue-100' : 'border-slate-800 text-slate-200 focus:border-blue-500'
            }`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {isGlobalSearchActive && (
            <div className="absolute right-3 top-2 flex items-center gap-1 px-1.5 py-0.5 bg-blue-500/20 rounded text-[9px] font-bold text-blue-400 uppercase tracking-tighter border border-blue-500/30">
              Global
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <button
              onClick={() => setIsCampaignFilterOpen((open) => !open)}
              disabled={isGlobalSearchActive || campaigns.length === 0}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${appliedCampaignIds.size > 0 ? 'bg-blue-600/20 border-blue-500/40 text-blue-300' : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'}`}
            >
              <Filter className="w-4 h-4" />
              Campaign{appliedCampaignIds.size > 0 ? ` (${appliedCampaignIds.size})` : ''}
              <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform ${isCampaignFilterOpen ? 'rotate-180' : ''}`} />
            </button>
            {isCampaignFilterOpen && <>
              <div className="fixed inset-0 z-30" onClick={() => setIsCampaignFilterOpen(false)} />
              <div className="absolute left-0 mt-2 w-[32rem] max-w-[calc(100vw-2rem)] bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-40 overflow-hidden">
                <div className="flex items-center justify-between p-2 border-b border-slate-800 bg-slate-950/50">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest px-2">Campaigns ({campaigns.length})</span>
                  <div className="flex items-center gap-3">
                    <button onClick={() => setFilterCampaignIds(new Set(campaigns.map((campaign) => campaign.id)))} className="text-[10px] font-bold text-blue-400 hover:text-blue-300">Select all</button>
                    {filterCampaignIds.size > 0 && <button onClick={() => setFilterCampaignIds(new Set())} className="text-[10px] font-bold text-blue-400 hover:text-blue-300 px-2">Clear</button>}
                  </div>
                </div>
                <div className="p-2 border-b border-slate-800"><div className="relative"><Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-500" /><input value={campaignFilterSearch} onChange={(e) => setCampaignFilterSearch(e.target.value)} placeholder="Buscar Campaign..." className="w-full bg-slate-950 border border-slate-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-600" /></div></div>
                <div className="max-h-64 overflow-y-auto custom-scrollbar p-1">
                  {visibleCampaigns.map((campaign) => <label key={campaign.id} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer ${filterCampaignIds.has(campaign.id) ? 'bg-blue-600/10' : 'hover:bg-slate-800/60'}`}>
                    <input type="checkbox" className="accent-blue-500" checked={filterCampaignIds.has(campaign.id)} onChange={() => setFilterCampaignIds((prev) => { const next = new Set(prev); if (next.has(campaign.id)) next.delete(campaign.id); else next.add(campaign.id); return next; })} />
                    <span className="flex-1 text-xs text-slate-200 break-words">{campaign.name}</span><span className="text-[9px] font-mono text-slate-600">ID {campaign.id}</span>
                  </label>)}
                  {visibleCampaigns.length === 0 && <p className="text-xs text-slate-600 px-3 py-4 text-center">No hay campañas con ese nombre.</p>}
                </div>
              </div>
            </>}
          </div>

          <div className="relative">
            <button
              onClick={() => setIsSiteFilterOpen((open) => !open)}
              disabled={filterCampaignIds.size === 0 || isGlobalSearchActive}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${appliedSiteFilterIds.size > 0 ? 'bg-blue-600/20 border-blue-500/40 text-blue-300' : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'}`}
            >
              <Filter className="w-4 h-4" />
              Site{appliedSiteFilterIds.size > 0 ? ` (${appliedSiteFilterIds.size})` : ''}
              <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform ${isSiteFilterOpen ? 'rotate-180' : ''}`} />
            </button>
            {isSiteFilterOpen && <>
              <div className="fixed inset-0 z-30" onClick={() => setIsSiteFilterOpen(false)} />
              <div className="absolute left-0 mt-2 w-[32rem] max-w-[calc(100vw-2rem)] bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-40 overflow-hidden">
                <div className="flex items-center justify-between p-2 border-b border-slate-800 bg-slate-950/50">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest px-2">Sites with creatives ({filterCampaignSitesWithCreatives.length})</span>
                  <div className="flex items-center gap-3">
                    <button onClick={() => setSelectedSiteFilterIds(new Set(filterCampaignSitesWithCreatives.map((site) => site.id)))} className="text-[10px] font-bold text-blue-400 hover:text-blue-300">Select all</button>
                    {selectedSiteFilterIds.size > 0 && <button onClick={() => setSelectedSiteFilterIds(new Set())} className="text-[10px] font-bold text-blue-400 hover:text-blue-300 px-2">Clear</button>}
                  </div>
                </div>
                <div className="p-2 border-b border-slate-800"><div className="relative"><Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-500" /><input value={siteFilterSearch} onChange={(e) => setSiteFilterSearch(e.target.value)} placeholder="Buscar Site..." className="w-full bg-slate-950 border border-slate-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-600" /></div></div>
                <div className="max-h-64 overflow-y-auto custom-scrollbar p-1">
                  {visibleFilterSites.map((site) => <label key={site.id} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer ${selectedSiteFilterIds.has(site.id) ? 'bg-blue-600/10' : 'hover:bg-slate-800/60'}`}>
                    <input type="checkbox" className="accent-blue-500" checked={selectedSiteFilterIds.has(site.id)} onChange={() => toggleSiteFilter(site.id)} />
                    <span className="flex-1 text-xs text-slate-200 break-words">{site.name}</span><span className="text-[9px] font-mono text-slate-600">ID {site.id}</span>
                  </label>)}
                  {visibleFilterSites.length === 0 && <p className="text-xs text-slate-600 px-3 py-4 text-center">No hay sites con creatividades.</p>}
                </div>
              </div>
            </>}
          </div>

          <div className="relative">
            <button
              onClick={handleTogglePlacementDropdown}
              disabled={filterCampaignIds.size === 0 || isGlobalSearchActive}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                appliedPlacementIds.size > 0
                  ? 'bg-blue-600/20 border-blue-500/40 text-blue-300'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Filter className="w-4 h-4" />
              Placements{appliedPlacementIds.size > 0 ? ` (${appliedPlacementIds.size})` : ''}
              <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform ${isPlacementFilterOpen ? 'rotate-180' : ''}`} />
            </button>

            {isPlacementFilterOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setIsPlacementFilterOpen(false)} />
                <div className="absolute left-0 mt-2 w-[32rem] max-w-[calc(100vw-2rem)] bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-40 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-between p-2 border-b border-slate-800 bg-slate-950/50">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest px-2">Placements with creatives ({filterCampaignPlacementsWithCreatives.length})</span>
                    <div className="flex items-center gap-3">
                      <button onClick={() => setSelectedPlacementIds(new Set(filterCampaignPlacementsWithCreatives.map((placement) => placement.id)))} className="text-[10px] font-bold text-blue-400 hover:text-blue-300">Select all</button>
                      {selectedPlacementIds.size > 0 && <button onClick={() => setSelectedPlacementIds(new Set())} className="text-[10px] font-bold text-blue-400 hover:text-blue-300 px-2">Clear</button>}
                    </div>
                  </div>
                  <div className="p-2 border-b border-slate-800"><div className="relative"><Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-500" /><input value={placementFilterSearch} onChange={(e) => setPlacementFilterSearch(e.target.value)} placeholder="Buscar Placement..." className="w-full bg-slate-950 border border-slate-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-600" /></div></div>
                  <div className="max-h-64 overflow-y-auto custom-scrollbar p-1">
                    {visibleFilterPlacements.length === 0 ? (
                      <p className="text-xs text-slate-600 px-3 py-4 text-center">No hay placements para esta campaña.</p>
                    ) : visibleFilterPlacements.map((placement) => {
                      const checked = selectedPlacementIds.has(placement.id);
                      return (
                        <label
                          key={placement.id}
                          className={`flex flex-wrap items-start gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${checked ? 'bg-blue-600/10' : 'hover:bg-slate-800/60'}`}
                        >
                          <input type="checkbox" className="accent-blue-500 mt-0.5 shrink-0" checked={checked} onChange={() => togglePlacementFilter(placement.id)} />
                          <span className="flex-1 min-w-0 text-xs text-slate-200 whitespace-normal break-words leading-5" title={placement.name}>{placement.name}</span>
                          <span className="shrink-0 text-[10px] font-mono text-slate-400">{placement.size}</span>
                          <span className="basis-full pl-6 text-[9px] font-mono text-slate-600 break-all">ID {placement.id}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="relative">
            <button
              onClick={handleToggleAdDropdown}
              disabled={filterCampaignIds.size === 0 || isGlobalSearchActive}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                appliedAdIds.size > 0
                  ? 'bg-blue-600/20 border-blue-500/40 text-blue-300'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Filter className="w-4 h-4" />
              Ads{appliedAdIds.size > 0 ? ` (${appliedAdIds.size})` : ''}
              <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform ${isAdFilterOpen ? 'rotate-180' : ''}`} />
            </button>

            {isAdFilterOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setIsAdFilterOpen(false)} />
                <div className="absolute left-0 mt-2 w-[32rem] max-w-[calc(100vw-2rem)] bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-40 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-between p-2 border-b border-slate-800 bg-slate-950/50">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest px-2">Ads with creatives ({filterableCampaignAds.length})</span>
                    <div className="flex items-center gap-3">
                      <button onClick={() => setSelectedAdIds(new Set(filterableCampaignAds.map((ad) => ad.id)))} className="text-[10px] font-bold text-blue-400 hover:text-blue-300">Select all</button>
                      {selectedAdIds.size > 0 && <button onClick={() => setSelectedAdIds(new Set())} className="text-[10px] font-bold text-blue-400 hover:text-blue-300 px-2">Clear</button>}
                    </div>
                  </div>
                  <div className="p-2 border-b border-slate-800"><div className="relative"><Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-500" /><input value={adFilterSearch} onChange={(e) => setAdFilterSearch(e.target.value)} placeholder="Buscar Ad..." className="w-full bg-slate-950 border border-slate-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-600" /></div></div>
                  <div className="max-h-64 overflow-y-auto custom-scrollbar p-1">
                    {visibleFilterAds.length === 0 ? (
                      <p className="text-xs text-slate-600 px-3 py-4 text-center">No hay ads para esta campaña.</p>
                    ) : visibleFilterAds.map((ad) => {
                      const checked = selectedAdIds.has(ad.id);
                      const linkedPlacementNames = ad.placementIds
                        .filter((id) => selectedPlacementIds.size === 0 || selectedPlacementIds.has(id))
                        .map((id) => filterCampaignPlacements.find((placement) => placement.id === id)?.name || id);
                      return (
                        <label
                          key={ad.id}
                          className={`flex items-start gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${checked ? 'bg-blue-600/10' : 'hover:bg-slate-800/60'}`}
                        >
                          <input type="checkbox" className="accent-blue-500 mt-0.5 shrink-0" checked={checked} onChange={() => toggleAdFilter(ad.id)} />
                          <span className="flex-1 min-w-0">
                            <span className="block text-xs text-slate-200 whitespace-normal break-words leading-5">{ad.name}</span>
                            <span className="block text-[10px] text-slate-400 whitespace-normal break-words">Placement: {linkedPlacementNames.join(', ') || '—'}</span>
                            <span className="block text-[9px] font-mono text-slate-600 break-all">ID {ad.id}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            onClick={handleLoadFilters}
            disabled={isLoadingPlacementCreatives || filterCampaignIds.size === 0 || isGlobalSearchActive}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoadingPlacementCreatives && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {isLoadingPlacementCreatives ? 'Cargando...' : 'Cargar'}
          </button>

          {(appliedCampaignIds.size > 0 || appliedSiteFilterIds.size > 0 || appliedAdIds.size > 0 || appliedPlacementIds.size > 0) && (
            <button
              onClick={handleClearFilters}
              className="text-xs font-bold text-slate-500 hover:text-slate-300 px-1"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 flex-wrap">
          <div className="flex p-1 bg-slate-950 rounded-lg border border-slate-800">
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-slate-800 text-blue-400' : 'text-slate-600 hover:text-slate-400'}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-slate-800 text-blue-400' : 'text-slate-600 hover:text-slate-400'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
          
          <button 
            onClick={() => {
              const input = document.getElementById('batch-upload-input');
              input?.click();
            }}
            disabled={!selectedAdvertiser}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border border-emerald-500/30 disabled:opacity-50 disabled:grayscale"
          >
            <UploadCloud className="w-4 h-4" />
            Batch Upload
          </button>

          <button
            onClick={() => {
              if (selectedCreativeIds.size === 0) return;
              setBulkEditInitialIds(Array.from(selectedCreativeIds));
              setIsBulkEditPanelOpen(true);
            }}
            disabled={!selectedAdvertiser || selectedCreativeIds.size === 0}
            title={selectedCreativeIds.size === 0 ? 'Selecciona al menos una creatividad en la tabla' : undefined}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border-blue-500/40 disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed"
          >
            <SearchCode className="w-4 h-4" />
            Edit{selectedCreativeIds.size > 0 ? ` (${selectedCreativeIds.size})` : ''}
          </button>

          <button
            onClick={handleUnassignSelectedCreatives}
            disabled={selectedAssignedCreativeCount === 0 || isUnassigningCreatives || isLoadingAssignments}
            title={selectedCreativeIds.size === 0
              ? 'Selecciona creatividades asignadas en la tabla'
              : selectedAssignedCreativeCount === 0
                ? 'Las creatividades seleccionadas no tienen asignaciones'
                : filterResolvedCreativeIds
                  ? 'Desasignar las creatividades seleccionadas solo de los Ads de los filtros cargados'
                  : 'Desasignar las creatividades seleccionadas de todos sus Ads'}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border-rose-500/30 disabled:opacity-40 disabled:grayscale disabled:cursor-not-allowed"
          >
            {isUnassigningCreatives ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unlink className="w-4 h-4" />}
            {isUnassigningCreatives ? 'Unassigning...' : `Unassign${selectedAssignedCreativeCount > 0 ? ` (${selectedAssignedCreativeCount})` : ''}`}
          </button>

          <div className="relative">
            <button
              onClick={() => setIsNewMenuOpen(!isNewMenuOpen)}
              disabled={toast.type === 'loading' && toast.show}
              className={`flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold whitespace-nowrap transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {toast.type === 'loading' && toast.show ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              Upload
              <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform ${isNewMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {isNewMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setIsNewMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-40 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="p-2 border-b border-slate-800 bg-slate-950/50">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest px-2">Creative</span>
                  </div>
                  <div className="p-1">
                    <button 
                      onClick={() => {
                        setIsGlobalSearchActive(!isGlobalSearchActive);
                        setIsNewMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors ${
                        isGlobalSearchActive 
                          ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' 
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <SearchCode className="w-4 h-4" />
                        Add from advertiser
                      </div>
                      {isGlobalSearchActive && <Check className="w-3 h-3" />}
                    </button>
                  </div>

                  <div className="p-2 border-b border-slate-800 bg-slate-950/50 mt-1">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest px-2">Upload</span>
                  </div>
                  <div className="p-1">
                    <button 
                      disabled={!selectedAdvertiser}
                      onClick={() => {
                        const input = document.getElementById('single-upload-input');
                        input?.click();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <UploadCloud className="w-4 h-4 text-blue-500" />
                      Upload one creative
                    </button>
                  </div>
                </div>
              </>
            )}

            <input 
              type="file" 
              id="single-upload-input" 
              className="hidden" 
              onChange={(e) => handleFileUpload(e, false)}
              accept="image/*,video/*"
            />
            <input 
              type="file" 
              id="batch-upload-input" 
              className="hidden" 
              multiple
              onChange={(e) => handleFileUpload(e, true)}
              accept="image/*,video/*"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6 custom-scrollbar relative">
        {batchProgress && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 w-full max-w-md animate-in slide-in-from-top-4 duration-300">
            <div className="bg-blue-600 rounded-2xl p-4 shadow-2xl shadow-blue-500/20 border border-blue-400/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-blue-100 uppercase tracking-widest">Batch Upload Progress</span>
                <span className="text-[10px] font-bold text-white">{batchProgress.current} / {batchProgress.total}</span>
              </div>
              <div className="w-full h-1.5 bg-blue-900/50 rounded-full overflow-hidden mb-2">
                <div 
                  className="h-full bg-white transition-all duration-300" 
                  style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
                />
              </div>
              <p className="text-[10px] text-blue-100 font-medium truncate italic">{batchProgress.status}</p>
            </div>
          </div>
        )}

        {!selectedAdvertiser ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center mb-6 border border-slate-800">
              <AlertCircle className="w-8 h-8 text-amber-500" />
            </div>
            <h3 className="text-slate-300 font-bold">No Advertiser Selected</h3>
            <p className="text-slate-500 text-xs mt-1 max-w-xs mx-auto">Please select an advertiser from the sidebar to view its creative assets.</p>
          </div>
        ) : filteredCreatives.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center mb-6 border border-slate-800">
              <ImageIcon className="w-8 h-8 text-slate-700" />
            </div>
            <h3 className="text-slate-300 font-bold">
              {appliedCreativeIds !== null ? 'No creatives returned for this filter' : 'No creatives found'}
            </h3>
            <p className="text-slate-500 text-xs mt-1 max-w-xs mx-auto">
              {appliedCreativeIds !== null
                ? 'CM360 returned no creative records for the selected Ads. Review the load notification or retry.'
                : 'Try syncing assets or adjusting your search terms.'}
            </p>
            <button 
              onClick={handleRefresh}
              className="mt-6 text-blue-500 hover:text-blue-400 text-xs font-bold uppercase tracking-widest flex items-center gap-2 mx-auto"
            >
              <RefreshCw className="w-4 h-4" /> Sync now
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
            {filteredCreatives.map((creative) => (
              <div key={creative.id} className="group bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all hover:shadow-xl hover:shadow-blue-500/5">
                <div className="aspect-square bg-slate-950 relative overflow-hidden flex items-center justify-center border-b border-slate-800">
                  {renderCreativePlaceholder(creative)}
                  <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    {creative.externalUrl && (
                      <a 
                        href={creative.externalUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="p-2 bg-blue-600 rounded-lg text-white hover:bg-blue-500 transition-colors shadow-lg flex items-center justify-center"
                        title="View in CM360"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <div className="relative">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveActionMenu(activeActionMenu === creative.id ? null : creative.id);
                        }}
                        className="p-2 bg-slate-800 rounded-lg text-white hover:bg-slate-700 transition-colors border border-slate-700"
                        title="Actions"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {activeActionMenu === creative.id && (
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 py-1 overflow-hidden animate-in fade-in slide-in-from-bottom-2">
                          {/* "Assign to Advertiser" / "Assign to Campaign" disabled: both ran copyCreative,
                              which duplicated the creative and uploaded a placeholder image as its asset. */}
                          <button
                            onClick={() => {
                              setCreativeToAssign(creative);
                              setDestCampaignId(selectedCampaign?.id || '');
                              setActiveModal('placement');
                              setActiveActionMenu(null);
                            }}
                            className="w-full flex items-center gap-3 px-4 py-2 text-xs text-slate-300 hover:bg-blue-600 hover:text-white transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Assign to Placement (Ad)
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="accent-blue-500 w-4 h-4"
                      checked={selectedCreativeIds.has(creative.id)}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleCreativeSelection(creative.id)}
                    />
                    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-blue-600/20 backdrop-blur-md border border-blue-500/30 text-[9px] font-bold text-blue-200 uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-sm bg-blue-400" />
                      {creative.size}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0 flex items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-200 truncate" title={creative.name}>
                        {creative.name}
                      </h4>
                      {creative.isDraft && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold uppercase">Draft</span>}
                      <button 
                        onClick={() => handleCopy(creative.name, creative.id)}
                        className={`shrink-0 p-1 rounded transition-all ${
                          copiedId === creative.id ? 'text-emerald-500 bg-emerald-500/10' : 'text-slate-600 hover:text-slate-400 hover:bg-slate-800'
                        }`}
                        title="Copy name"
                      >
                        {copiedId === creative.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                    {getIcon(creative.type)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-500 font-medium truncate max-w-[120px]">
                      {creative.type.replace(/_/g, ' ')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <div className={`w-1 h-1 rounded-full ${creative.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-600'}`} />
                      <span className="text-[9px] font-bold text-slate-600 uppercase tracking-tighter">{creative.status}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="list-surface bg-[#152542] border border-[#2a4163] rounded-2xl overflow-x-auto custom-scrollbar">
            <table className="w-full min-w-[1180px] text-left border-collapse">
              <colgroup>
                <col style={{ width: 44 }} />
                <col style={{ width: listColumnWidths.preview }} />
                <col style={{ width: listColumnWidths.name }} />
                <col style={{ width: listColumnWidths.type }} />
                <col style={{ width: listColumnWidths.size }} />
                <col style={{ width: listColumnWidths.status }} />
                <col style={{ width: listColumnWidths.assignment }} />
                <col style={{ width: 64 }} />
              </colgroup>
              <thead>
                <tr className="list-header-row bg-[#1b2d4d] border-b border-[#2a4163]">
                  <th className="p-4">
                    <input
                      type="checkbox"
                      className="accent-blue-500"
                      checked={filteredCreatives.length > 0 && filteredCreatives.every((c) => selectedCreativeIds.has(c.id))}
                      onChange={toggleSelectAllCreatives}
                    />
                  </th>
                  <th className="p-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 relative">Preview<div className="absolute right-0 top-0 h-full w-1 cursor-col-resize" onMouseDown={(e) => startListResize('preview', e.clientX, listColumnWidths.preview)} /></th>
                  <th className="p-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 relative">Name<div className="absolute right-0 top-0 h-full w-1 cursor-col-resize" onMouseDown={(e) => startListResize('name', e.clientX, listColumnWidths.name)} /></th>
                  <th className="p-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 relative">Type<div className="absolute right-0 top-0 h-full w-1 cursor-col-resize" onMouseDown={(e) => startListResize('type', e.clientX, listColumnWidths.type)} /></th>
                  <th className="p-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 relative">Dimensions<div className="absolute right-0 top-0 h-full w-1 cursor-col-resize" onMouseDown={(e) => startListResize('size', e.clientX, listColumnWidths.size)} /></th>
                  <th className="p-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 relative">Status<div className="absolute right-0 top-0 h-full w-1 cursor-col-resize" onMouseDown={(e) => startListResize('status', e.clientX, listColumnWidths.status)} /></th>
                  <th className="p-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 relative">Assignments Status<div className="absolute right-0 top-0 h-full w-1 cursor-col-resize" onMouseDown={(e) => startListResize('assignment', e.clientX, listColumnWidths.assignment)} /></th>
                  <th className="p-4 w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263a5b]">
                {filteredCreatives.map((creative) => (
                  <tr key={creative.id} className={`list-row group hover:bg-[#1b2d4d]/60 transition-colors ${selectedCreativeIds.has(creative.id) ? 'bg-[#1f3458]' : ''}`}>
                    <td className="p-4">
                      <input
                        type="checkbox"
                        className="accent-blue-500"
                        checked={selectedCreativeIds.has(creative.id)}
                        onChange={() => toggleCreativeSelection(creative.id)}
                      />
                    </td>
                    <td className="p-4">
                      <div className="w-10 h-10 bg-slate-950 rounded-lg border border-slate-800 overflow-hidden flex items-center justify-center">
                        {renderCreativePlaceholder(creative, true)}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-200">{creative.name}</span>
                        {creative.isDraft && <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold uppercase">Draft</span>}
                        <button 
                          onClick={() => handleCopy(creative.name, creative.id)}
                          className={`p-1 rounded transition-all ${
                            copiedId === creative.id ? 'text-emerald-500 bg-emerald-500/10' : 'text-slate-600 hover:text-slate-400 hover:bg-slate-800'
                          }`}
                          title="Copy name"
                        >
                          {copiedId === creative.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </td>
                    <td className="p-4 text-sm font-bold text-slate-300 uppercase tracking-wider">{creative.type.replace(/_/g, ' ')}</td>
                    <td className="p-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-700/40 border border-slate-500/40 text-sm font-bold text-slate-200">
                        <span className="w-1.5 h-1.5 rounded-sm bg-slate-300" />
                        {creative.size}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${creative.isDraft ? 'bg-amber-500' : creative.active ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50' : 'bg-slate-600'}`} />
                        <span className={`text-sm font-bold uppercase tracking-widest ${creative.isDraft ? 'text-amber-400' : creative.active ? 'text-emerald-400' : 'text-slate-300'}`}>
                          {creative.isDraft ? 'Draft' : (creative.active ? 'Active' : 'Paused')}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      {isLoadingAssignments ? (
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Checking...
                        </span>
                      ) : assignedAdIdsInScope(creative.id).length > 0 ? (
                        <span
                          className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-300"
                          title={filterResolvedCreativeIds
                            ? `Assigned to ${assignedAdIdsInScope(creative.id).length} Ad(s) in the loaded filters (${(assignmentAdIdsByCreative[creative.id] || []).length} in total)`
                            : `Assigned to ${(assignmentAdIdsByCreative[creative.id] || []).length} Ad(s)`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          Assigned
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-700/30 border border-slate-600/40 text-xs font-bold text-slate-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        {creative.externalUrl && (
                          <a 
                            href={creative.externalUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-md text-blue-400 hover:bg-blue-400/10 transition-all"
                            title="Open in CM360"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <div className="relative">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveActionMenu(activeActionMenu === creative.id ? null : creative.id);
                            }}
                            className="p-1.5 rounded-md text-slate-600 hover:bg-slate-800 hover:text-slate-300 transition-all"
                            title="Actions"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {activeActionMenu === creative.id && (
                            <div className="absolute right-full top-0 mr-2 w-48 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 py-1 overflow-hidden animate-in fade-in slide-in-from-right-2">
                              {/* "Assign to Advertiser" / "Assign to Campaign" disabled (see grid view menu). */}
                              <button
                                onClick={() => {
                                  setCreativeToAssign(creative);
                                  setDestCampaignId(selectedCampaign?.id || '');
                                  setActiveModal('placement');
                                  setActiveActionMenu(null);
                                }}
                                className="w-full flex items-center gap-3 px-4 py-2 text-xs text-slate-300 hover:bg-blue-600 hover:text-white transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Assign to Placement (Ad)
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Toast 
        {...toast} 
        onClose={() => setToast(prev => ({ ...prev, show: false }))} 
      />

      {isBulkEditPanelOpen && (
        <CreativeBulkEditPanel
          initialSelectedCreativeIds={bulkEditInitialIds}
          initialSiteIds={Array.from(appliedSiteFilterIds)}
          onClose={() => {
            setIsBulkEditPanelOpen(false);
            setBulkEditInitialIds(undefined);
            setSelectedCreativeIds(new Set());
          }}
          onToast={setToast}
        />
      )}

      {/* Upload Confirmation Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-start sm:items-center justify-center p-4 overflow-y-auto bg-slate-950/80 backdrop-blur-sm">
          <div className="my-4 max-h-[calc(100vh-2rem)] overflow-y-auto custom-scrollbar bg-slate-900 border border-slate-800 rounded-3xl p-8 w-full max-w-md shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-white mb-2">
              {pendingFiles.length > 0 ? `Batch Upload (${pendingFiles.length} files)` : 'Configure Creative'}
            </h3>
            <p className="text-slate-400 text-sm mb-6">
              {pendingFiles.length > 0 
                ? 'Select a common format and size for all files in this batch.' 
                : (selectedCampaign ? `Uploading to Campaign: ${selectedCampaign.name}` : 'Review the name and format before uploading to CM360.')}
            </p>
            
            <div className="space-y-4">
              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                <label className="text-[10px] uppercase font-bold text-slate-500">Destination Context</label>
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1">Advertiser</label>
                    <select
                      value={selectedAdvertiser?.id || ''}
                      onChange={(e) => {
                        const advertiser = advertisers.find((item) => item.id === e.target.value) || null;
                        setSelectedAdvertiser(advertiser);
                        setSelectedCampaign(null);
                        if (advertiser) fetchCampaigns(advertiser.id);
                      }}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="">Select advertiser</option>
                      {advertisers.map((advertiser) => (
                        <option key={advertiser.id} value={advertiser.id}>{advertiser.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-600 mb-1">Campaign</label>
                    <select
                      value={selectedCampaign?.id || ''}
                      onChange={(e) => {
                        const campaign = campaigns.find((item) => item.id === e.target.value) || null;
                        setSelectedCampaign(campaign);
                        setSelectedSiteIds(null);
                        if (campaign) {
                          fetchAds(campaign.id);
                          fetchPlacements(campaign.id);
                          fetchSites();
                        }
                      }}
                      disabled={!selectedAdvertiser}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500 disabled:opacity-50"
                    >
                      <option value="">Select campaign</option>
                      {campaigns
                        .filter((campaign) => !selectedAdvertiser || campaign.advertiserId === selectedAdvertiser.id)
                        .map((campaign) => (
                          <option key={campaign.id} value={campaign.id}>{campaign.name}</option>
                        ))}
                    </select>
                  </div>
                </div>
              </div>

              {pendingFiles.length > 0 && (
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-4">
                  <label className="text-[10px] uppercase font-bold text-slate-500">Naming Convention</label>

                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] uppercase font-bold text-slate-600 mb-1">Prefix</label>
                        <input
                          type="text"
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-blue-500 transition-all"
                          value={namingPrefix}
                          onChange={(e) => setNamingPrefix(e.target.value)}
                          placeholder="Prefix text..."
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] uppercase font-bold text-slate-600 mb-1">Suffix</label>
                        <input
                          type="text"
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-blue-500 transition-all"
                          value={namingSuffix}
                          onChange={(e) => setNamingSuffix(e.target.value)}
                          placeholder="Suffix text..."
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className={`w-8 h-4 rounded-full transition-all relative ${includeDate ? 'bg-blue-600' : 'bg-slate-800'}`}>
                        <div className={`absolute top-1 w-2 h-2 bg-white rounded-full transition-all ${includeDate ? 'left-5' : 'left-1'}`} />
                      </div>
                      <input 
                        type="checkbox" 
                        className="hidden" 
                        checked={includeDate} 
                        onChange={() => setIncludeDate(!includeDate)} 
                      />
                      <span className="text-[10px] font-bold text-slate-400 group-hover:text-slate-300 transition-colors">Append current date (DDMMYYYY)</span>
                    </label>

                    <div>
                      <label className="block text-[9px] uppercase font-bold text-slate-600 mb-1">Final names preview</label>
                      <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
                        {pendingFiles.slice(0, 3).map((file) => (
                          <p
                            key={`${file.name}-${file.lastModified}`}
                            className="text-[10px] font-mono leading-4 text-slate-300 break-all"
                          >
                            {buildBatchCreativeName(
                              file.name,
                              namingPrefix,
                              namingSuffix,
                              includeDate ? formatBatchDateToken() : '',
                            )}
                          </p>
                        ))}
                        {pendingFiles.length > 3 && (
                          <p className="text-[9px] font-bold text-slate-500">
                            +{pendingFiles.length - 3} more
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {pendingFiles.length === 0 && (
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Base Name</label>
                  <div className="flex items-center gap-2">
                    {selectedCampaign && (
                      <span className="px-2 py-3 bg-slate-950 border border-slate-800 rounded-xl text-[10px] font-mono text-slate-500">
                        {selectedCampaign.name.substring(0, 10)}_
                      </span>
                    )}
                    <input 
                      type="text"
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition-all"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Creative name..."
                    />
                  </div>
                </div>
              )}

              {pendingFiles.length === 0 && (
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Tech</label>
                  <select
                    value={selectedTech}
                    onChange={(e) => setSelectedTech(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition-all"
                  >
                    {TECH_OPTIONS.map((tech) => (
                      <option key={tech} value={tech}>{tech}</option>
                    ))}
                  </select>
                  <p className="text-[10px] text-slate-500 mt-2">This token is inserted before Format in creative naming.</p>
                </div>
              )}

              {pendingFiles.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Sites</label>
                    {campaignSites.length > 0 && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedSiteIds(new Set(campaignSites.map((s) => s.id)))}
                          className="text-[9px] font-bold text-blue-400 hover:text-blue-300"
                        >
                          Select all
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedSiteIds(new Set())}
                          className="text-[9px] font-bold text-slate-500 hover:text-slate-400"
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </div>
                  {!selectedCampaign && (
                    <p className="text-[10px] text-slate-500">Select a campaign first to load its Sites from CM360.</p>
                  )}
                  {selectedCampaign && campaignSites.length === 0 && (
                    <p className="text-[10px] text-slate-500">No Sites found for this campaign's Placements yet. They will appear once Placements load.</p>
                  )}
                  {campaignSites.length > 0 && (
                    <div className="grid grid-cols-1 gap-1.5 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                      {campaignSites.map((site) => {
                        const checked = effectiveSelectedSiteIds.has(site.id);
                        return (
                          <label
                            key={site.id}
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-all ${checked ? 'border-blue-500/50 bg-blue-600/10 text-slate-200' : 'border-slate-800 bg-slate-950 text-slate-500'}`}
                          >
                            <input
                              type="checkbox"
                              className="accent-blue-500"
                              checked={checked}
                              onChange={(e) => {
                                const next = new Set(effectiveSelectedSiteIds);
                                if (e.target.checked) next.add(site.id); else next.delete(site.id);
                                setSelectedSiteIds(next);
                              }}
                            />
                            <span className="truncate">{site.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                  <p className="text-[10px] text-slate-500 mt-2">Selected Sites are used in the file name and filter which Ads are eligible for auto-assignment. All Sites for this campaign are selected by default.</p>
                </div>
              )}

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Format</label>
                <select
                  value={selectedFormat}
                  onChange={(e) => {
                    const nextFormat = e.target.value;
                    setSelectedFormat(nextFormat);
                    setSelectedSize(CREATIVE_SPECS[nextFormat][0]);
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition-all"
                >
                  {CREATIVE_FORMATS.map((format) => (
                    <option key={format} value={format}>{format}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Size / Variant</label>
                <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto custom-scrollbar pr-1">
                  {CREATIVE_SPECS[selectedFormat].map(size => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`py-2 px-3 rounded-lg text-[10px] font-bold transition-all border text-left ${
                        selectedSize === size 
                          ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400' 
                          : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-400'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-[10px] uppercase font-bold text-slate-500">Ad Assignment</label>
                </div>

                {pendingFiles.length > 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
                    <button
                      onClick={() => setBatchAssignmentMode('auto')}
                      className={`py-2 rounded-lg text-[10px] font-bold border transition-all ${batchAssignmentMode === 'auto' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'}`}
                    >
                      Auto-match by size
                    </button>
                    <button
                      onClick={() => setBatchAssignmentMode('single')}
                      className={`py-2 rounded-lg text-[10px] font-bold border transition-all ${batchAssignmentMode === 'single' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'}`}
                    >
                      Assign all to one Ad
                    </button>
                    <button
                      onClick={() => setBatchAssignmentMode('none')}
                      className={`py-2 rounded-lg text-[10px] font-bold border transition-all ${batchAssignmentMode === 'none' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'}`}
                    >
                      Upload only
                    </button>
                  </div>
                )}

                <select
                  value={uploadAdId}
                  onChange={(e) => setUploadAdId(e.target.value)}
                  disabled={!selectedCampaign || (pendingFiles.length > 1 && batchAssignmentMode !== 'single')}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition-all disabled:opacity-50"
                >
                  <option value="">No ad assignment</option>
                  {campaignAds.map((ad) => (
                    <option key={ad.id} value={ad.id} disabled={isDefaultAd(ad)}>
                      {isDefaultAd(ad) ? `[DEFAULT - LOCKED] ${ad.name}` : ad.name}
                    </option>
                  ))}
                </select>
                {pendingFiles.length === 0 && (
                  <div className="mt-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Assignment Mode</label>
                    <select
                      value={uploadAssignMode}
                      onChange={(e) => setUploadAssignMode(e.target.value as 'add' | 'replace')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                    >
                      <option value="add">Add (keep existing creatives)</option>
                      <option value="replace">Replace (overwrite current creatives in Ad)</option>
                    </select>
                  </div>
                )}
                {!selectedCampaign && (
                  <p className="text-[10px] text-slate-500 mt-2">Select a campaign first to load Ads from CM360.</p>
                )}
                {pendingFiles.length > 1 && batchAssignmentMode === 'auto' && selectedCampaign && (
                  <p className="text-[10px] text-blue-400 mt-2">El lote busca Ads por tamaño. Si un placement compatible solo tiene Default Ad, se creará un Ad estándar con el nombre del placement y se le asignarán las creatividades del lote.</p>
                )}
                {pendingFiles.length > 1 && batchAssignmentMode === 'single' && (
                  <p className="text-[10px] text-slate-400 mt-2">All creatives in this batch will be assigned to the selected Ad.</p>
                )}
                {pendingFiles.length > 1 && batchAssignmentMode === 'none' && (
                  <p className="text-[10px] text-slate-400 mt-2">Creatives will be uploaded without Ad assignment.</p>
                )}
              </div>

              {pendingFiles.length > 0 && (
                <div className={`p-4 rounded-2xl border space-y-3 ${assignToDefaultAds && selectedCampaign ? 'bg-emerald-500/5 border-emerald-500/30' : 'bg-slate-950 border-slate-800'}`}>
                  <label className={`flex items-start gap-3 ${selectedCampaign ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}>
                    <input
                      type="checkbox"
                      className="accent-emerald-500 mt-0.5 w-4 h-4"
                      checked={assignToDefaultAds && !!selectedCampaign}
                      disabled={!selectedCampaign}
                      onChange={(e) => setAssignToDefaultAds(e.target.checked)}
                    />
                    <span>
                      <span className="block text-xs font-bold text-slate-200">Poner como Default</span>
                      <span className="block text-[10px] text-slate-400 mt-0.5">
                        Asigna cada creatividad subida a los Default Ads de su mismo tamaño (en los Sites seleccionados).
                        Si hay varios juegos del mismo tamaño, te preguntaré cuál poner como default.
                      </span>
                    </span>
                  </label>
                  {assignToDefaultAds && selectedCampaign && (
                    <>
                      <label className="flex items-start gap-2 text-xs text-slate-300">
                        <input type="checkbox" className="accent-emerald-500 mt-0.5" checked={createMissingDefaultAds}
                          onChange={(e) => setCreateMissingDefaultAds(e.target.checked)} />
                        <span>Crear Default Ads donde falten en placements compatibles. CM360 puede asociarlos también a otros placements compatibles de la campaña.</span>
                      </label>
                      <select
                        value={defaultAssignMode}
                        onChange={(e) => setDefaultAssignMode(e.target.value as 'replace' | 'add')}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                      >
                        <option value="replace">Sustituir la creatividad actual del Default Ad</option>
                        <option value="add">Añadir junto a las creatividades actuales del Default Ad</option>
                      </select>
                    </>
                  )}
                </div>
              )}

              {pendingFiles.length === 0 && (
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 mt-4">
                  <label className="block text-[9px] uppercase font-bold text-slate-600 mb-1">Final Name Preview</label>
                    <p className="text-xs font-mono text-blue-400 truncate">
                     {joinNameTokens([
                       selectedCampaign ? selectedCampaign.name.substring(0, 10) : '',
                       customName,
                       (selectedTech || 'DV360').trim().toUpperCase(),
                       selectedFormat,
                       selectedSize.replace(/\s+/g, '_')
                     ])}
                    </p>
                  </div>
                )}
              
              <div className="flex gap-3 pt-4 flex-wrap">
                <button 
                  onClick={() => {
                    setIsUploadModalOpen(false);
                    setPendingFiles([]);
                    setPendingFile(null);
                    setBatchPlans([]);
                    setManualPlanIndex(null);
                    setApplyManualSelectionToSameSize(true);
                    defaultSelectionRef.current = null;
                    setDefaultChoice(null);
                  }}
                  className="flex-1 py-3 text-slate-400 hover:text-white font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmUpload}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-emerald-600/20"
                >
                  {pendingFiles.length > 0 ? 'Start Batch' : 'Confirm & Upload'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {defaultChoice && (
        <div className="fixed inset-0 z-[120] flex items-start sm:items-center justify-center p-4 overflow-y-auto bg-slate-950/85 backdrop-blur-sm">
          <div className="my-4 bg-slate-900 border border-slate-800 rounded-3xl p-8 w-full max-w-2xl max-h-[calc(100vh-2rem)] overflow-y-auto custom-scrollbar shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-white mb-2">Creatividad para los Default Ads</h3>
            <p className="text-slate-400 text-sm mb-5">
              Elige la creatividad para cada tamaño. Se actualizarán los Default Ads existentes y, si lo has activado,
              CM360 creará los que falten en los placements compatibles.
            </p>

            <div className="space-y-2 mb-6">
              {defaultChoice.sets.map((set) => {
                const checked = defaultChoice.selectedSetKey === set.key;
                return (
                  <label
                    key={set.key}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${checked ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-slate-800 bg-slate-950 hover:border-slate-700'}`}
                  >
                    <input
                      type="radio"
                      name="default-set"
                      className="accent-emerald-500 mt-1"
                      checked={checked}
                      onChange={() => setDefaultChoice((prev) => prev && ({
                        ...prev,
                        selectedSetKey: set.key,
                        selection: selectDefaultsForSet(prev.entries, set.key, prev.selection),
                      }))}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-100 break-words">{set.key}</span>
                      <span className="flex flex-wrap gap-1 mt-1.5">
                        {set.sizes.map((size) => (
                          <span key={size} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">{size}</span>
                        ))}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="border border-slate-800 rounded-xl overflow-hidden">
              <div className="grid grid-cols-[90px_110px_1fr] gap-3 px-3 py-2 bg-slate-950 text-[10px] uppercase font-bold tracking-wider text-slate-500">
                <span>Tamaño</span><span>Default Ads</span><span>Creatividad default</span>
              </div>
              {defaultChoice.entries.map((entry) => (
                <div key={entry.size} className="grid grid-cols-[90px_110px_1fr] gap-3 px-3 py-2 border-t border-slate-800 items-center">
                  <span className="text-xs font-mono text-slate-200">{entry.size}</span>
                  <span className="text-xs text-slate-300">
                    {entry.defaultAds.length} existentes
                    {entry.missingPlacements.length > 0 && createMissingDefaultAds && ` · ${entry.missingPlacements.length} por crear`}
                  </span>
                  <select
                    value={defaultChoice.selection[entry.size] || ''}
                    disabled={getMatchingDefaultPlacements(entry.size).length === 0 ||
                      (entry.defaultAds.length === 0 && (!createMissingDefaultAds || entry.missingPlacements.length === 0))}
                    onChange={(e) => setDefaultChoice((prev) => prev && ({
                      ...prev,
                      selection: { ...prev.selection, [entry.size]: e.target.value },
                    }))}
                    className="w-full min-w-0 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 disabled:opacity-40"
                  >
                    <option value="">— Sin default —</option>
                    {entry.files.map((f) => (
                      <option key={f.fileId} value={f.fileId}>{f.name}</option>
                    ))}
                  </select>
                  {entry.missingPlacements.length > 0 && createMissingDefaultAds && (
                    <p className="col-span-3 text-[10px] text-amber-300">Sin Default: {entry.missingPlacements.map((p) => p.name).join(', ')}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-3 pt-6">
              <button
                onClick={() => setDefaultChoice(null)}
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
              >
                Volver
              </button>
              <button
                onClick={() => {
                  defaultSelectionRef.current = defaultChoice.selection;
                  setDefaultChoice(null);
                  confirmUpload();
                }}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                Continuar con la subida
              </button>
            </div>
          </div>
        </div>
      )}

      {manualPlanIndex !== null && batchPlans[manualPlanIndex] && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 w-full max-w-lg shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-white mb-2">Review Ads for file</h3>
            <p className="text-slate-400 text-sm mb-5">
              {batchPlans[manualPlanIndex].candidateAds.filter((ad) => !isDefaultAd(ad)).length} Ads were found for size <span className="text-blue-400 font-bold">{batchPlans[manualPlanIndex].finalSize}</span>. All are selected by default — uncheck any that shouldn't receive this creative.
            </p>

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 mb-4">
              <p className="text-xs text-slate-300 font-semibold whitespace-normal break-words leading-5">{batchPlans[manualPlanIndex].file.name}</p>
              <p className="text-[10px] text-slate-500 mt-2">
                Name size: {batchPlans[manualPlanIndex].sizeFromName || 'not detected'} · File size: {batchPlans[manualPlanIndex].sizeFromFile || 'not detected'}
              </p>
              {batchPlans[manualPlanIndex].mismatch && (
                <p className="text-[10px] text-amber-400 mt-2">Filename size and real file dimensions differ. Using real dimensions.</p>
              )}
            </div>

            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
              <input
                type="text"
                value={manualAdSearch}
                onChange={(e) => setManualAdSearch(e.target.value)}
                placeholder="Search Ads by name or ID..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                {filterManualAds(batchPlans[manualPlanIndex].candidateAds).length} results
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSelectAllVisibleManualAds}
                  className="text-[10px] font-bold text-blue-400 hover:text-blue-300"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={handleClearVisibleManualAds}
                  className="text-[10px] font-bold text-blue-400 hover:text-blue-300"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
              {filterManualAds(batchPlans[manualPlanIndex].candidateAds).map((ad) => {
                const checked = batchPlans[manualPlanIndex].selectedAdIds.includes(ad.id);
                return (
                  <label
                    key={ad.id}
                    className={`flex items-center gap-3 w-full text-left p-3 rounded-xl border transition-all ${
                      isDefaultAd(ad)
                        ? 'border-slate-700 bg-slate-900/60 text-slate-500 cursor-not-allowed'
                        : checked
                          ? 'border-blue-500/50 bg-blue-600/10 cursor-pointer'
                          : 'border-slate-800 bg-slate-950 hover:border-blue-500/50 hover:bg-blue-600/10 cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="accent-blue-500"
                      checked={checked}
                      disabled={isDefaultAd(ad)}
                      onChange={() => handleToggleManualAd(ad.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-semibold whitespace-normal break-words leading-5 ${isDefaultAd(ad) ? 'text-slate-500' : 'text-slate-200'}`}>
                        {isDefaultAd(ad) ? `[DEFAULT - LOCKED] ${ad.name}` : ad.name}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1 font-mono">Ad ID: {ad.id}</p>
                    </div>
                  </label>
                );
              })}
              {filterManualAds(batchPlans[manualPlanIndex].candidateAds).length === 0 && (
                <p className="px-3 py-6 text-center text-xs text-slate-500">No Ads match this search.</p>
              )}
            </div>

            <label className="mt-4 flex items-center gap-2 text-[11px] text-slate-300">
              <input
                type="checkbox"
                checked={applyManualSelectionToSameSize}
                onChange={(e) => setApplyManualSelectionToSameSize(e.target.checked)}
                className="accent-blue-500"
              />
              Apply this selection to remaining files with the same size ({batchPlans[manualPlanIndex].finalSize})
            </label>

            <div className="flex gap-3 pt-6">
              <button
                onClick={handleManualSkipFile}
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
              >
                Skip this file
              </button>
              <button
                onClick={handleManualConfirm}
                className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                Confirm ({batchPlans[manualPlanIndex].selectedAdIds.length} selected)
              </button>
            </div>
          </div>
        </div>
      )}

      {batchReport !== null && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 w-full max-w-3xl max-h-[calc(100vh-2rem)] overflow-y-auto custom-scrollbar shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-bold text-white">Batch Upload Report</h3>
              <button
                onClick={() => setBatchReport(null)}
                className="text-slate-500 hover:text-white"
              >
                <XIcon size={18} />
              </button>
            </div>
            <p className="text-slate-400 text-sm mb-5">
              {batchReport.filter((r) => r.status === 'assigned' || r.status === 'uploaded_only').length} of {batchReport.length} files completed without issues.
              {batchReport.some((r) => r.status === 'skipped') && ' Some files were skipped by you during manual Ad selection.'}
              {batchReport.some((r) => r.status === 'assign_failed' || r.status === 'upload_failed') && ' Some files need attention — see details below.'}
            </p>

            <div className="space-y-2">
              {batchReport.map((row, idx) => {
                const statusStyles: Record<BatchReportRow['status'], { label: string; className: string }> = {
                  assigned: { label: 'Uploaded & Assigned', className: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10' },
                  uploaded_only: { label: row.defaultInfo?.ok ? 'Default listo' : 'Uploaded (no assignment)', className: 'text-blue-400 border-blue-500/40 bg-blue-500/10' },
                  skipped: { label: 'Assignment Skipped', className: 'text-amber-400 border-amber-500/40 bg-amber-500/10' },
                  assign_failed: { label: 'Assignment Failed', className: 'text-rose-400 border-rose-500/40 bg-rose-500/10' },
                  upload_failed: { label: 'Upload Failed', className: 'text-rose-400 border-rose-500/40 bg-rose-500/10' },
                };
                const style = statusStyles[row.status];
                return (
                  <div key={idx} className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <p className="text-xs font-semibold text-slate-200 truncate">{row.fileName}</p>
                      <span className={`text-[9px] font-bold uppercase px-2 py-1 rounded-full border ${style.className}`}>{style.label}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Size: <span className="text-slate-300 font-mono">{row.size}</span>
                      {' · '}Sites: <span className="text-slate-300">{row.siteNames}</span>
                      {row.adName && (
                        <>{' · '}Ad: <span className="text-slate-300">{row.adName}</span></>
                      )}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">{row.detail}</p>
                    {row.defaultInfo && (
                      <p className={`text-[10px] mt-1 font-semibold ${row.defaultInfo.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                        Default: {row.defaultInfo.text}
                      </p>
                    )}
                    {row.link && (
                      <a href={row.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10px] text-blue-400 hover:text-blue-300 mt-1">
                        View in CM360 <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex gap-3 pt-6">
              <button
                onClick={() => setBatchReport(null)}
                className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assignment Modals */}
      {activeModal === 'advertiser' && creativeToAssign && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 w-full max-w-md shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-white mb-2">Assign to Advertiser</h3>
            <p className="text-slate-400 text-sm mb-6">This will copy the creative "{creativeToAssign.name}" to the selected advertiser's library.</p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Destination Advertiser</label>
                <select 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition-all appearance-none"
                  value={destAdvertiserId}
                  onChange={(e) => setDestAdvertiserId(e.target.value)}
                >
                  <option value="">Select an advertiser...</option>
                  {advertisers.map(adv => (
                    <option key={adv.id} value={adv.id}>{adv.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setActiveModal(null)}
                  className="flex-1 px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleAssign}
                  disabled={!destAdvertiserId || isAssigning}
                  className="flex-1 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isAssigning ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Copy'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'campaign' && creativeToAssign && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 w-full max-w-md shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-white mb-2">Assign to Campaign</h3>
            <p className="text-slate-400 text-sm mb-6">The creative "{creativeToAssign.name}" will be made available in the selected campaign.</p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Advertiser</label>
                <select 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition-all appearance-none"
                  value={destAdvertiserId}
                  onChange={(e) => setDestAdvertiserId(e.target.value)}
                >
                  <option value="">Select an advertiser...</option>
                  {advertisers.map(adv => (
                    <option key={adv.id} value={adv.id}>{adv.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Campaign</label>
                <select 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition-all appearance-none"
                  value={destCampaignId}
                  onChange={(e) => setDestCampaignId(e.target.value)}
                  disabled={!destAdvertiserId}
                >
                  <option value="">Select a campaign...</option>
                  {campaigns.map(camp => (
                    <option key={camp.id} value={camp.id}>{camp.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setActiveModal(null)}
                  className="flex-1 px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    handleAssign();
                  }}
                  disabled={!destCampaignId || isAssigning}
                  className="flex-1 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isAssigning ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Assignment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'placement' && creativeToAssign && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 w-full max-w-md shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-white mb-2">Assign to Placement (Ad)</h3>
            <p className="text-slate-400 text-sm mb-6">Create a new Ad linking "{creativeToAssign.name}" to a specific placement.</p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Campaign</label>
                <select 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition-all appearance-none"
                  value={destCampaignId}
                  onChange={(e) => setDestCampaignId(e.target.value)}
                >
                  <option value="">Select a campaign...</option>
                  {campaigns.map(camp => (
                    <option key={camp.id} value={camp.id}>{camp.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Placement</label>
                <select 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition-all appearance-none"
                  value={destPlacementId}
                  onChange={(e) => setDestPlacementId(e.target.value)}
                  disabled={!destCampaignId}
                >
                  <option value="">Select a placement...</option>
                  {placements.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.size})</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setActiveModal(null)}
                  className="flex-1 px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleAssignToPlacement}
                  disabled={!destPlacementId || isAssigning}
                  className="flex-1 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isAssigning ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Ad'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Guide Modal */}
      {isErrorGuideOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 w-full max-w-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-200 relative">
            <button 
              onClick={() => setIsErrorGuideOpen(false)}
              className="absolute top-6 right-6 p-2 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-all"
            >
              <XIcon className="w-5 h-5" />
            </button>
            
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-blue-600/10 rounded-xl flex items-center justify-center">
                <HelpCircle className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Guía de Errores CM360</h3>
                <p className="text-slate-400 text-sm">Traducción de errores técnicos a lenguaje natural.</p>
              </div>
            </div>
            
            <div className="space-y-3 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
              {Object.entries(CM360_ERROR_MAPPING).map(([code, error]) => (
                <div key={code} className="p-4 bg-slate-950/50 border border-slate-800 rounded-2xl hover:border-slate-700 transition-all">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono text-slate-600 uppercase tracking-widest">{code === 'default' ? 'Otros' : `Error ${code}`}</span>
                    <span className="text-xs font-bold text-blue-400">{error.title}</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{error.description}</p>
                </div>
              ))}
            </div>
            
            <div className="mt-8 p-4 bg-blue-600/5 border border-blue-500/20 rounded-2xl">
              <p className="text-[11px] text-blue-400/80 leading-relaxed italic">
                * El error 100012 suele ocurrir cuando el formato elegido (ej: Video) no coincide con el archivo subido (ej: una imagen .png). Asegúrate de que el archivo y el formato seleccionado en la modal sean coherentes.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreativeGrid;
