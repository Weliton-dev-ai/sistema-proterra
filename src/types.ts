export type ServiceModule = 'fundiaria' | 'ambiental' | 'credito';

export type CalculationType =
  | 'geo_base_ha_vertices'
  | 'base_plus_ha'
  | 'per_ha'
  | 'fixed_qty'
  | 'tiered_ha'
  | 'porte_lar'
  | 'percent_credit_min';

export type EnterprisePorte = 'pequeno' | 'medio' | 'grande' | 'excepcional';

export type ProposalStatus =
  | 'Em Análise'
  | 'Aprovada'
  | 'Em Execução'
  | 'Concluída'
  | 'Recusada';

export type AppTab = 'builder' | 'saved' | 'fees' | 'company';

export interface ProducerPropertyData {
  producerName: string;
  cpfCnpj: string;
  whatsapp: string;
  farmName: string;
  municipalityUf: string;
  areaHectares: number;
  registryInfo: string;
  creditAmount: number;
}

export interface SelectedServiceItem {
  id: string;
  catalogId: string;
  module: ServiceModule;
  name: string;
  description: string;
  calcType: CalculationType;
  // Editable parameters
  basePrice: number;
  perHectare: number;
  hectares: number;
  syncHectaresWithProperty: boolean;
  verticesCount: number;
  perVertex: number;
  quantity: number;
  percentage: number;
  minPrice: number;
  creditAmount: number;
  syncCreditWithProperty: boolean;
  porte: EnterprisePorte;
  notes: string;
}

export interface OperationalExpenses {
  travelKm: number;
  travelRatePerKm: number;
  fieldDays: number;
  fieldDailyRate: number;
  artFee: number;
  emolumentsFee: number;
  embedInServices: boolean;
}

export interface CommercialConditions {
  discountType: 'amount' | 'percent';
  discountValue: number;
  executionDeadline: string;
  paymentTerms: string;
  validityDays: number;
  generalNotes: string;
}

export interface Proposal {
  id: string;
  number: string;
  createdAt: string;
  updatedAt: string;
  status: ProposalStatus;
  producer: ProducerPropertyData;
  services: SelectedServiceItem[];
  expenses: OperationalExpenses;
  conditions: CommercialConditions;
}

export interface CarTier {
  id: string;
  label: string;
  maxHa: number | null; // null means unlimited (above previous)
  price: number;
}

export interface ServiceCatalogFee {
  catalogId: string;
  module: ServiceModule;
  name: string;
  shortDesc: string;
  calcType: CalculationType;
  basePrice: number;
  perHectare: number;
  perVertex: number;
  defaultVertices: number;
  percentage: number;
  minPrice: number;
  unitLabel: string;
}

export interface FeeScheduleConfig {
  services: Record<string, ServiceCatalogFee>;
  carTiers: CarTier[];
  larPortePrices: Record<EnterprisePorte, number>;
  defaultTravelRatePerKm: number;
  defaultFieldDailyRate: number;
  defaultArtFee: number;
  defaultEmolumentsFee: number;
}

export interface CompanySettings {
  companyName: string;
  tradeName: string;
  subtitle: string;
  cnpj: string;
  creaCompany: string;
  technicalLeadName: string;
  technicalLeadTitle: string;
  technicalLeadCrea: string;
  address: string;
  phone: string;
  email: string;
  pixKey: string;
  bankDetails: string;
  generalTerms: string;
}

export interface FinancialSummary {
  servicesSubtotal: number;
  expensesSubtotal: number;
  travelTotal: number;
  dailyTotal: number;
  grossTotal: number;
  discountAmount: number;
  grandTotal: number;
}
