import {
  DEFAULT_COMPANY_SETTINGS,
  DEFAULT_FEE_SCHEDULE,
  INITIAL_SAMPLE_PROPOSALS,
} from '../data/defaults';
import { CompanySettings, FeeScheduleConfig, Proposal } from '../types';

const KEYS = {
  PROPOSALS: 'proterra_proposals_v1',
  FEES: 'proterra_fee_schedule_v1',
  COMPANY: 'proterra_company_settings_v1',
};

export function loadProposals(): Proposal[] {
  try {
    const raw = localStorage.getItem(KEYS.PROPOSALS);
    if (!raw) {
      localStorage.setItem(KEYS.PROPOSALS, JSON.stringify(INITIAL_SAMPLE_PROPOSALS));
      return INITIAL_SAMPLE_PROPOSALS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_SAMPLE_PROPOSALS;
  } catch {
    return INITIAL_SAMPLE_PROPOSALS;
  }
}

export function saveProposals(proposals: Proposal[]): void {
  try {
    localStorage.setItem(KEYS.PROPOSALS, JSON.stringify(proposals));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadFeeSchedule(): FeeScheduleConfig {
  try {
    const raw = localStorage.getItem(KEYS.FEES);
    if (!raw) {
      localStorage.setItem(KEYS.FEES, JSON.stringify(DEFAULT_FEE_SCHEDULE));
      return DEFAULT_FEE_SCHEDULE;
    }
    const parsed = JSON.parse(raw) as Partial<FeeScheduleConfig>;
    return {
      ...DEFAULT_FEE_SCHEDULE,
      ...parsed,
      services: {
        ...DEFAULT_FEE_SCHEDULE.services,
        ...(parsed.services ?? {}),
      },
      carTiers: parsed.carTiers?.length ? parsed.carTiers : DEFAULT_FEE_SCHEDULE.carTiers,
      larPortePrices: {
        ...DEFAULT_FEE_SCHEDULE.larPortePrices,
        ...(parsed.larPortePrices ?? {}),
      },
    };
  } catch {
    return DEFAULT_FEE_SCHEDULE;
  }
}

export function saveFeeSchedule(config: FeeScheduleConfig): void {
  try {
    localStorage.setItem(KEYS.FEES, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function loadCompanySettings(): CompanySettings {
  try {
    const raw = localStorage.getItem(KEYS.COMPANY);
    if (!raw) {
      localStorage.setItem(KEYS.COMPANY, JSON.stringify(DEFAULT_COMPANY_SETTINGS));
      return DEFAULT_COMPANY_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<CompanySettings>;
    return {
      ...DEFAULT_COMPANY_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_COMPANY_SETTINGS;
  }
}

export function saveCompanySettings(settings: CompanySettings): void {
  try {
    localStorage.setItem(KEYS.COMPANY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}
