import {
  CompanySettings,
  EnterprisePorte,
  FeeScheduleConfig,
  FinancialSummary,
  Proposal,
  SelectedServiceItem,
} from '../types';

export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatNumber(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatDateBR(isoDate: string): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function suggestPorteByHectares(ha: number): EnterprisePorte {
  if (ha <= 100) return 'pequeno';
  if (ha <= 500) return 'medio';
  if (ha <= 1500) return 'grande';
  return 'excepcional';
}

export const PORTE_LABELS: Record<EnterprisePorte, string> = {
  pequeno: 'Porte Pequeno (até 100 ha)',
  medio: 'Porte Médio (101 a 500 ha)',
  grande: 'Porte Grande (501 a 1.500 ha)',
  excepcional: 'Porte Excepcional (> 1.500 ha)',
};

export function resolveCarTierPrice(
  hectares: number,
  feeConfig: FeeScheduleConfig
): { price: number; label: string } {
  const sorted = [...feeConfig.carTiers].sort((a, b) => {
    if (a.maxHa === null) return 1;
    if (b.maxHa === null) return -1;
    return a.maxHa - b.maxHa;
  });

  for (const tier of sorted) {
    if (tier.maxHa === null || hectares <= tier.maxHa) {
      return { price: tier.price, label: tier.label };
    }
  }
  const last = sorted[sorted.length - 1];
  return last ? { price: last.price, label: last.label } : { price: 1500, label: 'Padrão' };
}

export function calculateServiceItemTotal(
  item: SelectedServiceItem,
  feeConfig: FeeScheduleConfig
): number {
  const qty = Math.max(1, item.quantity || 1);
  const ha = Math.max(0, item.hectares || 0);
  const base = Math.max(0, item.basePrice || 0);
  const perHa = Math.max(0, item.perHectare || 0);
  const vertices = Math.max(0, item.verticesCount || 0);
  const perVertex = Math.max(0, item.perVertex || 0);
  const pct = Math.max(0, item.percentage || 0);
  const minPrice = Math.max(0, item.minPrice || 0);
  const credit = Math.max(0, item.creditAmount || 0);

  switch (item.calcType) {
    case 'geo_base_ha_vertices':
      return (base + ha * perHa + vertices * perVertex) * qty;
    case 'base_plus_ha':
      return (base + ha * perHa) * qty;
    case 'per_ha':
      return (base + ha * perHa) * qty;
    case 'fixed_qty':
      return base * qty;
    case 'tiered_ha': {
      // If basePrice is kept synced or customized, use basePrice * qty
      // When hectares change and syncHectaresWithProperty is true, builder updates basePrice from carTiers
      return base * qty;
    }
    case 'porte_lar': {
      const portePrice =
        item.basePrice > 0 ? item.basePrice : feeConfig.larPortePrices[item.porte] ?? 0;
      return portePrice * qty;
    }
    case 'percent_credit_min': {
      const calculated = credit * (pct / 100);
      return Math.max(minPrice, calculated) * qty;
    }
    default:
      return base * qty;
  }
}

export function calculateProposalSummary(
  proposal: Pick<Proposal, 'services' | 'expenses' | 'conditions'>,
  feeConfig: FeeScheduleConfig
): FinancialSummary {
  const servicesSubtotal = proposal.services.reduce(
    (sum, item) => sum + calculateServiceItemTotal(item, feeConfig),
    0
  );

  const travelTotal =
    Math.max(0, proposal.expenses.travelKm || 0) *
    Math.max(0, proposal.expenses.travelRatePerKm || 0);
  const dailyTotal =
    Math.max(0, proposal.expenses.fieldDays || 0) *
    Math.max(0, proposal.expenses.fieldDailyRate || 0);
  const artFee = Math.max(0, proposal.expenses.artFee || 0);
  const emolumentsFee = Math.max(0, proposal.expenses.emolumentsFee || 0);

  const expensesSubtotal = travelTotal + dailyTotal + artFee + emolumentsFee;
  const grossTotal = servicesSubtotal + expensesSubtotal;

  let discountAmount = 0;
  if (proposal.conditions.discountType === 'percent') {
    const pct = Math.min(100, Math.max(0, proposal.conditions.discountValue || 0));
    discountAmount = grossTotal * (pct / 100);
  } else {
    discountAmount = Math.min(grossTotal, Math.max(0, proposal.conditions.discountValue || 0));
  }

  const grandTotal = Math.max(0, grossTotal - discountAmount);

  return {
    servicesSubtotal,
    expensesSubtotal,
    travelTotal,
    dailyTotal,
    grossTotal,
    discountAmount,
    grandTotal,
  };
}

/**
 * When embedInServices is true, distributes operational expenses proportionally across
 * services so the client sees a clean service-only breakdown matching the gross total.
 */
export function getDisplayedServiceTotal(
  item: SelectedServiceItem,
  proposal: Pick<Proposal, 'services' | 'expenses' | 'conditions'>,
  feeConfig: FeeScheduleConfig
): number {
  const raw = calculateServiceItemTotal(item, feeConfig);
  if (!proposal.expenses.embedInServices) return raw;

  const summary = calculateProposalSummary(proposal, feeConfig);
  if (summary.servicesSubtotal <= 0) {
    const count = Math.max(1, proposal.services.length);
    return raw + summary.expensesSubtotal / count;
  }
  const share = raw / summary.servicesSubtotal;
  return raw + summary.expensesSubtotal * share;
}

export function formatPhoneMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function formatCpfCnpjMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 11) {
    // CPF: 000.000.000-00
    return digits
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1-$2');
  }
  // CNPJ: 00.000.000/0000-00
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export function buildWhatsAppProposalUrl(
  proposal: Proposal,
  feeConfig: FeeScheduleConfig,
  company: CompanySettings
): string {
  const digits = proposal.producer.whatsapp.replace(/\D/g, '');
  const phoneWithCountry = digits.startsWith('55') ? digits : `55${digits}`;
  const summary = calculateProposalSummary(proposal, feeConfig);

  const serviceLines = proposal.services
    .map((s) => {
      const val = getDisplayedServiceTotal(s, proposal, feeConfig);
      return `• ${s.name}: ${formatBRL(val)}`;
    })
    .join('\n');

  const creditLine =
    proposal.producer.creditAmount > 0
      ? `\nCrédito Rural Pretendido: ${formatBRL(proposal.producer.creditAmount)}`
      : '';

  const expensesLine =
    !proposal.expenses.embedInServices && summary.expensesSubtotal > 0
      ? `\nDespesas Operacionais / Taxas: ${formatBRL(summary.expensesSubtotal)}`
      : '';

  const discountLine =
    summary.discountAmount > 0
      ? `\nDesconto Comercial: -${formatBRL(summary.discountAmount)}`
      : '';

  const message = [
    `*${company.tradeName.toUpperCase()}*`,
    `Proposta Técnica *${proposal.number}*`,
    ``,
    `Olá, *${proposal.producer.producerName}*! Segue o resumo da sua proposta para a propriedade *${proposal.producer.farmName}* (${formatNumber(proposal.producer.areaHectares, 1)} ha${proposal.producer.municipalityUf ? ` - ${proposal.producer.municipalityUf}` : ''}):`,
    creditLine,
    ``,
    `*Escopo Técnico:*`,
    serviceLines,
    expensesLine,
    discountLine,
    ``,
    `*Investimento Total: ${formatBRL(summary.grandTotal)}*`,
    `Prazo estimado: ${proposal.conditions.executionDeadline}`,
    `Condições de pagamento: ${proposal.conditions.paymentTerms}`,
    `Validade: ${proposal.conditions.validityDays} dias`,
    ``,
    `Atenciosamente,`,
    `${company.technicalLeadName} (${company.technicalLeadCrea})`,
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  const encoded = encodeURIComponent(message);
  return digits.length >= 10
    ? `https://wa.me/${phoneWithCountry}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function generateNextProposalNumber(existing: Proposal[]): string {
  const year = new Date().getFullYear();
  const prefix = `PROP-${year}-`;
  let maxSeq = 0;
  for (const p of existing) {
    if (p.number.startsWith(prefix)) {
      const num = parseInt(p.number.slice(prefix.length), 10);
      if (!Number.isNaN(num) && num > maxSeq) maxSeq = num;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}
