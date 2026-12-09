
export type Status = 'Active' | 'Paused' | 'Draft' | 'Completed';

export interface Advertiser {
  id: string;
  name: string;
}

export interface Campaign {
  id: string;
  advertiserId: string;
  name: string;
  status: Status;
  startDate: string;
  endDate: string;
  budget: number;
  objective: string;
  updatedAt: string;
  isEuPolitical?: boolean;
  landingPageId?: string;
  landingPageUrl?: string;
  isDraft?: boolean;
  originalData?: Partial<Campaign>;
}

export interface Site {
  id: string;
  name: string;
  url: string;
}

export interface Placement {
  id: string;
  campaignId: string;
  name: string;
  siteId: string;
  size: string;
  type: 'Display' | 'Video' | 'Native';
  compatibility: 'DISPLAY' | 'DISPLAY_INTERSTITIAL' | 'IN_STREAM_VIDEO' | 'IN_STREAM_AUDIO';
  status: Status;
  startDate: string;
  endDate: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  externalUrl?: string;
  isDraft?: boolean;
  originalData?: Partial<Placement>;
}

export interface Creative {
  id: string;
  name: string;
  type: string;
  size: string;
  status: Status;
  active: boolean;
  startDate?: string;
  startTime?: string;
  endDate?: string;
  thumbnailUrl: string;
  placementIds: string[];
  externalUrl?: string;
  landingPageId?: string;
  landingPageUrl?: string;
  // Draft-only: landing to apply per Site (siteId -> landing). Only the creative's
  // assignments in Ads of those Sites are changed; other Sites keep their landing.
  landingBySite?: Record<string, { landingPageId?: string; url?: string }>;
  isDraft?: boolean;
  originalData?: Partial<Creative>;
}

export interface Ad {
  id: string;
  name: string;
  type?: string; // CM360 ad type, e.g. AD_SERVING_STANDARD_AD, AD_SERVING_DEFAULT_AD
  campaignId: string;
  active: boolean;
  status: Status;
  placementIds: string[];
  creativeIds: string[];
  startTime?: string;
  endTime?: string;
  externalUrl?: string;
  isDraft?: boolean;
  originalData?: Partial<Ad>;
}

export interface BatchItem {
  id: string;
  name: string;
  siteId: string;
  size: string;
  startDate: string;
  endDate: string;
  errors: string[];
}

export type ViewType = 'Campaigns' | 'Placements' | 'Ads' | 'Creatives' | 'Audit' | 'AuditQuantcast' | 'FormatReport' | 'TrafficFolder' | 'QuantcastNative' | 'AIHelper' | 'Guia' | 'Settings';
