import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  Compass,
  FileCheck2,
  FileText,
  Leaf,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Truck,
} from 'lucide-react';
import { MODULE_METADATA } from '../data/defaults';
import {
  EnterprisePorte,
  FeeScheduleConfig,
  Proposal,
  SelectedServiceItem,
  ServiceCatalogFee,
  ServiceModule,
} from '../types';
import {
  calculateProposalSummary,
  calculateServiceItemTotal,
  formatBRL,
  formatCpfCnpjMask,
  formatNumber,
  formatPhoneMask,
  PORTE_LABELS,
  resolveCarTierPrice,
  suggestPorteByHectares,
} from '../utils/calculations';

interface BudgetBuilderProps {
  proposal: Proposal;
  feeConfig: FeeScheduleConfig;
  isEditingExisting: boolean;
  onChangeProposal: (updated: Proposal) => void;
  onSaveProposal: (proposal: Proposal) => void;
  onSaveAndPreviewPdf: (proposal: Proposal) => void;
  onResetToNew: () => void;
}

type BuilderStep = 1 | 2 | 3 | 4;

export const BudgetBuilder: React.FC<BudgetBuilderProps> = ({
  proposal,
  feeConfig,
  isEditingExisting,
  onChangeProposal,
  onSaveProposal,
  onSaveAndPreviewPdf,
  onResetToNew,
}) => {
  const [step, setStep] = useState<BuilderStep>(1);
  const [activeModule, setActiveModule] = useState<ServiceModule>('fundiaria');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const summary = useMemo(
    () => calculateProposalSummary(proposal, feeConfig),
    [proposal, feeConfig]
  );

  const catalogByModule = useMemo(() => {
    const list = Object.values(feeConfig.services);
    return {
      fundiaria: list.filter((s) => s.module === 'fundiaria'),
      ambiental: list.filter((s) => s.module === 'ambiental'),
      credito: list.filter((s) => s.module === 'credito'),
    };
  }, [feeConfig]);

  const updateProducer = (patch: Partial<Proposal['producer']>) => {
    const nextProducer = { ...proposal.producer, ...patch };
    let nextServices = proposal.services;

    // Auto-sync property hectares to synced service items
    if (typeof patch.areaHectares === 'number') {
      const ha = Math.max(0, patch.areaHectares);
      const carTier = resolveCarTierPrice(ha, feeConfig);
      const suggestedPorte = suggestPorteByHectares(ha);

      nextServices = nextServices.map((srv) => {
        if (!srv.syncHectaresWithProperty) return srv;
        if (srv.calcType === 'tiered_ha') {
          return { ...srv, hectares: ha, basePrice: carTier.price };
        }
        if (srv.calcType === 'porte_lar') {
          return {
            ...srv,
            hectares: ha,
            porte: suggestedPorte,
            basePrice: feeConfig.larPortePrices[suggestedPorte],
          };
        }
        return { ...srv, hectares: ha };
      });
    }

    // Auto-sync credit amount to synced credit service items
    if (typeof patch.creditAmount === 'number') {
      const credit = Math.max(0, patch.creditAmount);
      nextServices = nextServices.map((srv) =>
        srv.syncCreditWithProperty ? { ...srv, creditAmount: credit } : srv
      );
    }

    onChangeProposal({
      ...proposal,
      producer: nextProducer,
      services: nextServices,
      updatedAt: new Date().toISOString(),
    });
  };

  const addServiceFromCatalog = (cat: ServiceCatalogFee) => {
    const ha = Math.max(0, proposal.producer.areaHectares || 0);
    const credit = Math.max(0, proposal.producer.creditAmount || 0);
    const carTier = resolveCarTierPrice(ha, feeConfig);
    const suggestedPorte = suggestPorteByHectares(ha);

    const newItem: SelectedServiceItem = {
      id: `srv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      catalogId: cat.catalogId,
      module: cat.module,
      name: cat.name,
      description: cat.shortDesc,
      calcType: cat.calcType,
      basePrice:
        cat.calcType === 'tiered_ha'
          ? carTier.price
          : cat.calcType === 'porte_lar'
          ? feeConfig.larPortePrices[suggestedPorte]
          : cat.basePrice,
      perHectare: cat.perHectare,
      hectares: cat.catalogId === 'prada' ? Math.min(ha || 20, 20) : ha,
      syncHectaresWithProperty: cat.catalogId !== 'prada',
      verticesCount: cat.defaultVertices || 0,
      perVertex: cat.perVertex,
      quantity: 1,
      percentage: cat.percentage,
      minPrice: cat.minPrice,
      creditAmount: credit,
      syncCreditWithProperty: cat.module === 'credito',
      porte: suggestedPorte,
      notes: '',
    };

    onChangeProposal({
      ...proposal,
      services: [...proposal.services, newItem],
      updatedAt: new Date().toISOString(),
    });
  };

  const updateServiceItem = (id: string, patch: Partial<SelectedServiceItem>) => {
    const nextServices = proposal.services.map((item) => {
      if (item.id !== id) return item;
      const merged = { ...item, ...patch };
      if (patch.porte && item.calcType === 'porte_lar') {
        merged.basePrice = feeConfig.larPortePrices[patch.porte];
      }
      if (patch.hectares !== undefined && item.calcType === 'tiered_ha') {
        merged.basePrice = resolveCarTierPrice(patch.hectares, feeConfig).price;
      }
      return merged;
    });

    onChangeProposal({
      ...proposal,
      services: nextServices,
      updatedAt: new Date().toISOString(),
    });
  };

  const removeServiceItem = (id: string) => {
    onChangeProposal({
      ...proposal,
      services: proposal.services.filter((item) => item.id !== id),
      updatedAt: new Date().toISOString(),
    });
  };

  const updateExpenses = (patch: Partial<Proposal['expenses']>) => {
    onChangeProposal({
      ...proposal,
      expenses: { ...proposal.expenses, ...patch },
      updatedAt: new Date().toISOString(),
    });
  };

  const updateConditions = (patch: Partial<Proposal['conditions']>) => {
    onChangeProposal({
      ...proposal,
      conditions: { ...proposal.conditions, ...patch },
      updatedAt: new Date().toISOString(),
    });
  };

  const validateProposal = (): boolean => {
    const errors: string[] = [];
    if (!proposal.producer.producerName.trim()) {
      errors.push('Informe o Nome Completo ou Razão Social do Produtor Rural (Etapa 1).');
    }
    if (!proposal.producer.whatsapp.trim() || proposal.producer.whatsapp.replace(/\D/g, '').length < 10) {
      errors.push('Informe um WhatsApp / Telefone válido com DDD (Etapa 1).');
    }
    if (!proposal.producer.farmName.trim()) {
      errors.push('Informe o Nome da Fazenda / Propriedade Rural (Etapa 1).');
    }
    if (proposal.services.length === 0) {
      errors.push('Adicione pelo menos um serviço técnico no orçamento (Etapa 2).');
    }
    setValidationErrors(errors);
    if (errors.length > 0 && (!proposal.producer.producerName.trim() || !proposal.producer.whatsapp.trim() || !proposal.producer.farmName.trim())) {
      setStep(1);
    } else if (errors.length > 0 && proposal.services.length === 0) {
      setStep(2);
    }
    return errors.length === 0;
  };

  const handleSave = () => {
    if (!validateProposal()) return;
    onSaveProposal(proposal);
  };

  const handlePreviewPdf = () => {
    if (!validateProposal()) return;
    onSaveAndPreviewPdf(proposal);
  };

  const previewCatalogPrice = (cat: ServiceCatalogFee): number => {
    const ha = Math.max(0, proposal.producer.areaHectares || 0);
    const credit = Math.max(0, proposal.producer.creditAmount || 0);
    const carTier = resolveCarTierPrice(ha, feeConfig);
    const porte = suggestPorteByHectares(ha);

    const mockItem: SelectedServiceItem = {
      id: 'preview',
      catalogId: cat.catalogId,
      module: cat.module,
      name: cat.name,
      description: cat.shortDesc,
      calcType: cat.calcType,
      basePrice:
        cat.calcType === 'tiered_ha'
          ? carTier.price
          : cat.calcType === 'porte_lar'
          ? feeConfig.larPortePrices[porte]
          : cat.basePrice,
      perHectare: cat.perHectare,
      hectares: cat.catalogId === 'prada' ? Math.min(ha || 20, 20) : ha,
      syncHectaresWithProperty: true,
      verticesCount: cat.defaultVertices || 0,
      perVertex: cat.perVertex,
      quantity: 1,
      percentage: cat.percentage,
      minPrice: cat.minPrice,
      creditAmount: credit,
      syncCreditWithProperty: true,
      porte,
      notes: '',
    };
    return calculateServiceItemTotal(mockItem, feeConfig);
  };

  const steps: Array<{ id: BuilderStep; title: string; subtitle: string }> = [
    { id: 1, title: 'Etapa 1', subtitle: 'Produtor & Fazenda' },
    { id: 2, title: 'Etapa 2', subtitle: 'Serviços Técnicos' },
    { id: 3, title: 'Etapa 3', subtitle: 'Despesas de Campo' },
    { id: 4, title: 'Etapa 4', subtitle: 'Fechamento Comercial' },
  ];

  const moduleIcons: Record<ServiceModule, React.ReactNode> = {
    fundiaria: <Compass className="w-4 h-4 shrink-0" />,
    ambiental: <Leaf className="w-4 h-4 shrink-0" />,
    credito: <Banknote className="w-4 h-4 shrink-0" />,
  };

  return (
    <div className="space-y-6">
      {/* Top Action & Stepper Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#1E3A2F]">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
              {isEditingExisting ? `Editando Proposta ${proposal.number}` : 'Novo Orçamento Técnico'}
            </h2>
            <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
              {proposal.number}
            </span>
          </div>
          <p className="text-sm text-[#94A89E] mt-0.5">
            Preencha os dados da propriedade, selecione os módulos técnicos e gere a proposta comercial em PDF.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {isEditingExisting && (
            <button
              type="button"
              onClick={onResetToNew}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#C5D3CC] bg-[#0F1F18] border border-[#1E3A2F] rounded-lg hover:border-emerald-500/40 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Iniciar Novo Orçamento
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-emerald-300 bg-[#0F1F18] border border-emerald-500/40 rounded-lg hover:bg-emerald-500/15 transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="w-4 h-4" />
            Salvar Proposta
          </button>
          <button
            type="button"
            onClick={handlePreviewPdf}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B0F0D] bg-[#10B981] rounded-lg hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-4 h-4" />
            Visualizar PDF
          </button>
        </div>
      </div>

      {/* Validation Alert */}
      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/50 text-amber-200"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-amber-300">
                Verifique os campos obrigatórios antes de concluir:
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-amber-100/90">
                {validationErrors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 4-Step Progress Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {steps.map((s) => {
          const isCurrent = step === s.id;
          const isDone =
            (s.id === 1 &&
              Boolean(
                proposal.producer.producerName.trim() &&
                  proposal.producer.whatsapp.trim() &&
                  proposal.producer.farmName.trim()
              )) ||
            (s.id === 2 && proposal.services.length > 0) ||
            (s.id === 3 && step > 3) ||
            (s.id === 4 && isEditingExisting);

          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl border text-left transition-colors ${
                isCurrent
                  ? 'bg-[#0F1F18] border-emerald-500 text-white'
                  : 'bg-[#0E1512] border-[#1E3A2F] text-[#9BB0A5] hover:border-emerald-500/40 hover:text-white'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-mono font-semibold ${
                      isCurrent ? 'text-emerald-400' : 'text-[#738B7F]'
                    }`}
                  >
                    {s.title}
                  </span>
                  {isDone && !isCurrent && (
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                </div>
                <p className="text-xs sm:text-sm font-medium truncate mt-0.5">
                  {s.subtitle}
                </p>
              </div>
              <span
                className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-mono shrink-0 ${
                  isCurrent
                    ? 'bg-emerald-500 text-[#0B0F0D] font-bold'
                    : 'bg-[#15241D] text-[#8FA59A]'
                }`}
              >
                {s.id}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Content + Sticky Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Workspace (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* ETAPA 1 */}
          {step === 1 && (
            <section className="p-5 sm:p-6 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F] space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-[#1E3A2F] pb-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    Etapa 1: Dados do Produtor Rural e da Propriedade
                  </h3>
                  <p className="text-xs sm:text-sm text-[#94A89E] mt-1">
                    A área total em hectares alimenta automaticamente os cálculos fundiários e ambientais.
                  </p>
                </div>
                <MapPin className="w-5 h-5 text-emerald-400 shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                    Nome Completo ou Razão Social do Produtor Rural <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={proposal.producer.producerName}
                    onChange={(e) => updateProducer({ producerName: e.target.value })}
                    placeholder="Ex: João Batista de Almeida / Agropecuária Boa Vista Ltda."
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white placeholder-[#5B7065] focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                    CPF ou CNPJ
                  </label>
                  <input
                    type="text"
                    value={proposal.producer.cpfCnpj}
                    onChange={(e) =>
                      updateProducer({ cpfCnpj: formatCpfCnpjMask(e.target.value) })
                    }
                    placeholder="000.000.000-00 ou 00.000.000/0001-00"
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white placeholder-[#5B7065] focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                    WhatsApp / Telefone com DDD <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="tel"
                    value={proposal.producer.whatsapp}
                    onChange={(e) =>
                      updateProducer({ whatsapp: formatPhoneMask(e.target.value) })
                    }
                    placeholder="(93) 99100-0000"
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white placeholder-[#5B7065] focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                    Nome da Fazenda / Propriedade Rural <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={proposal.producer.farmName}
                    onChange={(e) => updateProducer({ farmName: e.target.value })}
                    placeholder="Ex: Fazenda Horizonte Verde"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white placeholder-[#5B7065] focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                    Município / UF
                  </label>
                  <input
                    type="text"
                    value={proposal.producer.municipalityUf}
                    onChange={(e) => updateProducer({ municipalityUf: e.target.value })}
                    placeholder="Ex: Altamira - PA"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white placeholder-[#5B7065] focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D4AF37] mb-1.5">
                    Área Total da Propriedade em Hectares (ha) <span className="text-emerald-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={proposal.producer.areaHectares || ''}
                      onChange={(e) =>
                        updateProducer({ areaHectares: parseFloat(e.target.value) || 0 })
                      }
                      placeholder="150"
                      className="w-full px-3.5 py-2.5 pr-12 text-sm font-mono tabular-nums rounded-lg bg-[#0B0F0D] border border-[#D4AF37]/50 text-white placeholder-[#5B7065] focus:outline-none focus:border-[#D4AF37]"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-[#D4AF37]">
                      ha
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8FA59A] mt-1">
                    Faixa CAR detectada: {resolveCarTierPrice(proposal.producer.areaHectares || 0, feeConfig).label}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                    Número do CAR / Matrícula / Código INCRA (opcional)
                  </label>
                  <input
                    type="text"
                    value={proposal.producer.registryInfo}
                    onChange={(e) => updateProducer({ registryInfo: e.target.value })}
                    placeholder="Ex: Matrícula 4.512 · CCIR 024.112.001-8"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white placeholder-[#5B7065] focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </section>
          )}

          {/* ETAPA 2 */}
          {step === 2 && (
            <section className="space-y-6">
              {/* Module Selector Card */}
              <div className="p-5 sm:p-6 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F] space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1E3A2F] pb-4">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      Etapa 2: Seleção dos Serviços Técnicos
                    </h3>
                    <p className="text-xs sm:text-sm text-[#94A89E] mt-0.5">
                      Combine serviços de Regularização Fundiária, Adequação Ambiental e Crédito Rural no mesmo orçamento.
                    </p>
                  </div>
                  <div className="text-xs font-mono text-[#D4AF37] tabular-nums">
                    Área base: {formatNumber(proposal.producer.areaHectares, 1)} ha
                  </div>
                </div>

                {/* 3 Module Tabs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(['fundiaria', 'ambiental', 'credito'] as ServiceModule[]).map((mod) => {
                    const meta = MODULE_METADATA[mod];
                    const active = activeModule === mod;
                    const countInQuote = proposal.services.filter((s) => s.module === mod).length;

                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() => setActiveModule(mod)}
                        className={`flex flex-col items-start p-3.5 rounded-xl border text-left transition-colors ${
                          active
                            ? 'bg-[#122920] border-emerald-500 text-white'
                            : 'bg-[#0B0F0D] border-[#1E3A2F] text-[#9BB0A5] hover:border-emerald-500/40 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                              active ? 'text-emerald-400' : 'text-[#7B9387]'
                            }`}
                          >
                            {moduleIcons[mod]}
                            {meta.code}
                          </span>
                          {countInQuote > 0 && (
                            <span className="text-[11px] font-mono tabular-nums text-[#D4AF37]">
                              {countInQuote} {countInQuote === 1 ? 'item' : 'itens'}
                            </span>
                          )}
                        </div>
                        <span className="text-sm font-semibold mt-1">{meta.title}</span>
                        <span className="text-[11px] text-[#839A8E] mt-0.5">{meta.agencies}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Highlighted Credit Input inside Módulo C */}
                {activeModule === 'credito' && (
                  <div className="p-4 rounded-xl bg-[#0B0F0D] border border-[#D4AF37]/50 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <label className="block text-sm font-semibold text-[#D4AF37]">
                          Valor do Financiamento / Crédito Pretendido (R$)
                        </label>
                        <p className="text-xs text-[#94A89E]">
                          Base de cálculo automático para projetos de Custeio e Investimento Rural.
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {[150000, 500000, 850000, 1500000].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => updateProducer({ creditAmount: preset })}
                            className="px-2.5 py-1 text-[11px] font-mono tabular-nums rounded bg-[#13261E] border border-[#1E3A2F] text-[#B8C7BF] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
                          >
                            {formatBRL(preset)}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono text-[#D4AF37]">
                        R$
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={proposal.producer.creditAmount || ''}
                        onChange={(e) =>
                          updateProducer({ creditAmount: parseFloat(e.target.value) || 0 })
                        }
                        placeholder="500000"
                        className="w-full pl-11 pr-4 py-3 text-base font-mono font-semibold tabular-nums rounded-lg bg-[#0F1F18] border border-[#D4AF37]/60 text-white focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>
                )}

                {/* Catalog Services Grid for Active Module */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#8FA59A]">
                    <span>Serviços disponíveis em {MODULE_METADATA[activeModule].title}</span>
                    <span>Valores estimados com base na propriedade</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {catalogByModule[activeModule].map((cat) => {
                      const estimated = previewCatalogPrice(cat);
                      const existingCount = proposal.services.filter(
                        (s) => s.catalogId === cat.catalogId
                      ).length;

                      return (
                        <div
                          key={cat.catalogId}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#0B0F0D] border border-[#1E3A2F] hover:border-emerald-500/40 transition-colors"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-sm font-semibold text-white">{cat.name}</h4>
                              {existingCount > 0 && (
                                <span className="text-[11px] font-medium text-emerald-400">
                                  · {existingCount} adicionado{existingCount > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#8FA59A]">{cat.shortDesc}</p>
                            <p className="text-[11px] font-mono text-[#6F877B]">
                              Regra: {cat.unitLabel}
                            </p>
                          </div>

                          <div className="flex items-center sm:flex-col sm:items-end justify-between gap-2 shrink-0">
                            <div className="text-left sm:text-right">
                              <span className="block text-[10px] text-[#7B9387]">Estimativa</span>
                              <span className="font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
                                {formatBRL(estimated)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => addServiceFromCatalog(cat)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#10B981] text-[#0B0F0D] hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Adicionar
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Selected Services Customization List */}
              <div className="p-5 sm:p-6 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F] space-y-4">
                <div className="flex items-center justify-between border-b border-[#1E3A2F] pb-3">
                  <div>
                    <h4 className="font-display text-base font-semibold text-white">
                      Serviços Incluídos no Orçamento ({proposal.services.length})
                    </h4>
                    <p className="text-xs text-[#94A89E]">
                      Ajuste parâmetros individuais (hectares, marcos, percentual, quantidade) ou adicione observações técnicas.
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                    {formatBRL(summary.servicesSubtotal)}
                  </span>
                </div>

                {proposal.services.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-[#1E3A2F] rounded-xl">
                    <p className="text-sm text-[#94A89E]">
                      Nenhum serviço técnico adicionado ainda.
                    </p>
                    <p className="text-xs text-[#6B8276] mt-1">
                      Clique em "Adicionar" em qualquer serviço dos módulos acima para compor a proposta.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {proposal.services.map((item, idx) => {
                      const itemTotal = calculateServiceItemTotal(item, feeConfig);

                      return (
                        <div
                          key={item.id}
                          className="p-4 rounded-xl bg-[#0B0F0D] border border-[#1E3A2F] space-y-3.5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-[11px] text-[#8FA59A]">
                                <span className="font-mono text-emerald-400">
                                  #{String(idx + 1).padStart(2, '0')}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{MODULE_METADATA[item.module].title}</span>
                              </div>
                              <h5 className="text-sm font-semibold text-white mt-0.5">
                                {item.name}
                              </h5>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-mono text-sm font-bold text-[#D4AF37] tabular-nums">
                                {formatBRL(itemTotal)}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeServiceItem(item.id)}
                                title="Remover serviço"
                                className="p-1.5 rounded-lg text-[#8FA59A] hover:text-rose-400 hover:bg-rose-950/40 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Dynamic Parameter Inputs per calcType */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                            {item.calcType === 'geo_base_ha_vertices' && (
                              <>
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Valor Base (R$)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    step={50}
                                    value={item.basePrice}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        basePrice: parseFloat(e.target.value) || 0,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Hectares (ha)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.1"
                                    value={item.hectares}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        hectares: parseFloat(e.target.value) || 0,
                                        syncHectaresWithProperty: false,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    R$ / Hectare
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.5"
                                    value={item.perHectare}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        perHectare: parseFloat(e.target.value) || 0,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Marcos ({formatBRL(item.perVertex)}/un)
                                  </label>
                                  <div className="flex gap-1.5">
                                    <input
                                      type="number"
                                      min={0}
                                      value={item.verticesCount}
                                      onChange={(e) =>
                                        updateServiceItem(item.id, {
                                          verticesCount: parseInt(e.target.value, 10) || 0,
                                        })
                                      }
                                      title="Quantidade de marcos"
                                      className="w-1/2 px-2 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                    />
                                    <input
                                      type="number"
                                      min={0}
                                      step={10}
                                      value={item.perVertex}
                                      onChange={(e) =>
                                        updateServiceItem(item.id, {
                                          perVertex: parseFloat(e.target.value) || 0,
                                        })
                                      }
                                      title="Valor por marco (R$)"
                                      className="w-1/2 px-2 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                    />
                                  </div>
                                </div>
                              </>
                            )}

                            {(item.calcType === 'base_plus_ha' || item.calcType === 'per_ha') && (
                              <>
                                {item.calcType === 'base_plus_ha' && (
                                  <div>
                                    <label className="block text-[11px] text-[#8FA59A] mb-1">
                                      Valor Base (R$)
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      step={50}
                                      value={item.basePrice}
                                      onChange={(e) =>
                                        updateServiceItem(item.id, {
                                          basePrice: parseFloat(e.target.value) || 0,
                                        })
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                    />
                                  </div>
                                )}
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    {item.catalogId === 'prada'
                                      ? 'Área Degradada (ha)'
                                      : 'Área (ha)'}
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.1"
                                    value={item.hectares}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        hectares: parseFloat(e.target.value) || 0,
                                        syncHectaresWithProperty: false,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Valor / Hectare (R$)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.5"
                                    value={item.perHectare}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        perHectare: parseFloat(e.target.value) || 0,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Qtd. Processos
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    value={item.quantity}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                              </>
                            )}

                            {item.calcType === 'fixed_qty' && (
                              <>
                                <div className="col-span-1 sm:col-span-2">
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Valor Unitário (R$)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    step={50}
                                    value={item.basePrice}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        basePrice: parseFloat(e.target.value) || 0,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                                <div className="col-span-1 sm:col-span-2">
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    {item.catalogId === 'laudo_vistoria'
                                      ? 'Qtd. de Vistorias / Laudos'
                                      : 'Quantidade'}
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    value={item.quantity}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                              </>
                            )}

                            {item.calcType === 'tiered_ha' && (
                              <>
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Área do CAR (ha)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.1"
                                    value={item.hectares}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        hectares: parseFloat(e.target.value) || 0,
                                        syncHectaresWithProperty: false,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Honorário da Faixa ({resolveCarTierPrice(item.hectares, feeConfig).label})
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    step={50}
                                    value={item.basePrice}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        basePrice: parseFloat(e.target.value) || 0,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Qtd. Imóveis
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    value={item.quantity}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                              </>
                            )}

                            {item.calcType === 'porte_lar' && (
                              <>
                                <div className="col-span-2">
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Porte do Empreendimento
                                  </label>
                                  <select
                                    value={item.porte}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        porte: e.target.value as EnterprisePorte,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  >
                                    {(Object.keys(PORTE_LABELS) as EnterprisePorte[]).map((p) => (
                                      <option key={p} value={p}>
                                        {PORTE_LABELS[p]}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Valor Base (R$)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    step={100}
                                    value={item.basePrice}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        basePrice: parseFloat(e.target.value) || 0,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Quantidade
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    value={item.quantity}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                              </>
                            )}

                            {item.calcType === 'percent_credit_min' && (
                              <>
                                <div className="col-span-2">
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Valor Financiado Base (R$)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    step={1000}
                                    value={item.creditAmount}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        creditAmount: parseFloat(e.target.value) || 0,
                                        syncCreditWithProperty: false,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Percentual (%)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.1"
                                    value={item.percentage}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        percentage: parseFloat(e.target.value) || 0,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#8FA59A] mb-1">
                                    Mínimo Garantido (R$)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    step={100}
                                    value={item.minPrice}
                                    onChange={(e) =>
                                      updateServiceItem(item.id, {
                                        minPrice: parseFloat(e.target.value) || 0,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                              </>
                            )}
                          </div>

                          {/* Specific technical notes */}
                          <div>
                            <input
                              type="text"
                              value={item.notes}
                              onChange={(e) =>
                                updateServiceItem(item.id, { notes: e.target.value })
                              }
                              placeholder="Observações técnicas específicas deste item (ex: inclui marcos de concreto, linha FNO, etc.)"
                              className="w-full px-3 py-1.5 text-xs rounded bg-[#0F1F18]/60 border border-[#1E3A2F] text-[#DCE6E1] placeholder-[#5A7065] focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ETAPA 3 */}
          {step === 3 && (
            <section className="p-5 sm:p-6 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F] space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-[#1E3A2F] pb-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    Etapa 3: Despesas Operacionais de Campo e Taxas
                  </h3>
                  <p className="text-xs sm:text-sm text-[#94A89E] mt-1">
                    Configure deslocamento, diárias de campo, ARTs e emolumentos (opcional e somável).
                  </p>
                </div>
                <Truck className="w-5 h-5 text-emerald-400 shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Travel */}
                <div className="p-4 rounded-xl bg-[#0B0F0D] border border-[#1E3A2F] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">Deslocamento Técnico</span>
                    <span className="font-mono text-xs font-semibold text-[#D4AF37] tabular-nums">
                      {formatBRL(summary.travelTotal)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#8FA59A] mb-1">
                        Distância Ida e Volta (km)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={10}
                        value={proposal.expenses.travelKm || ''}
                        onChange={(e) =>
                          updateExpenses({ travelKm: parseFloat(e.target.value) || 0 })
                        }
                        placeholder="0"
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#8FA59A] mb-1">
                        Valor por km (R$)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.1"
                        value={proposal.expenses.travelRatePerKm}
                        onChange={(e) =>
                          updateExpenses({
                            travelRatePerKm: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Field Days */}
                <div className="p-4 rounded-xl bg-[#0B0F0D] border border-[#1E3A2F] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">
                      Diárias de Equipe / Topografia
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#D4AF37] tabular-nums">
                      {formatBRL(summary.dailyTotal)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#8FA59A] mb-1">
                        Quantidade de Diárias
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={proposal.expenses.fieldDays || ''}
                        onChange={(e) =>
                          updateExpenses({ fieldDays: parseInt(e.target.value, 10) || 0 })
                        }
                        placeholder="0"
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#8FA59A] mb-1">
                        Valor da Diária (R$)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={25}
                        value={proposal.expenses.fieldDailyRate}
                        onChange={(e) =>
                          updateExpenses({
                            fieldDailyRate: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                {/* ART */}
                <div className="p-4 rounded-xl bg-[#0B0F0D] border border-[#1E3A2F] space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-white">
                      Taxa de ART (CREA)
                    </label>
                    <button
                      type="button"
                      onClick={() => updateExpenses({ artFee: feeConfig.defaultArtFee })}
                      className="text-[11px] text-emerald-400 hover:underline"
                    >
                      Usar padrão ({formatBRL(feeConfig.defaultArtFee)})
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={proposal.expenses.artFee || ''}
                    onChange={(e) =>
                      updateExpenses({ artFee: parseFloat(e.target.value) || 0 })
                    }
                    placeholder="0,00"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Emoluments */}
                <div className="p-4 rounded-xl bg-[#0B0F0D] border border-[#1E3A2F] space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-white">
                      Emolumentos e Taxas de Protocolo
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateExpenses({ emolumentsFee: feeConfig.defaultEmolumentsFee })
                      }
                      className="text-[11px] text-emerald-400 hover:underline"
                    >
                      Usar padrão ({formatBRL(feeConfig.defaultEmolumentsFee)})
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={10}
                    value={proposal.expenses.emolumentsFee || ''}
                    onChange={(e) =>
                      updateExpenses({ emolumentsFee: parseFloat(e.target.value) || 0 })
                    }
                    placeholder="0,00"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Embed vs Itemize Option */}
              <div className="p-4 rounded-xl bg-[#0B0F0D] border border-[#1E3A2F] space-y-3">
                <span className="block text-xs font-semibold text-[#C5D3CC]">
                  Apresentação das Despesas na Proposta PDF
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => updateExpenses({ embedInServices: false })}
                    className={`p-3.5 rounded-lg border text-left transition-colors ${
                      !proposal.expenses.embedInServices
                        ? 'bg-[#11261E] border-emerald-500 text-white'
                        : 'bg-[#0F1F18]/50 border-[#1E3A2F] text-[#8FA59A] hover:text-white'
                    }`}
                  >
                    <span className="block text-sm font-semibold">
                      Exibir discriminado na proposta
                    </span>
                    <span className="block text-xs text-[#8FA59A] mt-0.5">
                      Mostra deslocamento, diárias e taxas em quadro separado no PDF.
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateExpenses({ embedInServices: true })}
                    className={`p-3.5 rounded-lg border text-left transition-colors ${
                      proposal.expenses.embedInServices
                        ? 'bg-[#11261E] border-emerald-500 text-white'
                        : 'bg-[#0F1F18]/50 border-[#1E3A2F] text-[#8FA59A] hover:text-white'
                    }`}
                  >
                    <span className="block text-sm font-semibold">
                      Embutir despesas nos honorários
                    </span>
                    <span className="block text-xs text-[#8FA59A] mt-0.5">
                      Rateia as despesas proporcionalmente nos itens técnicos sem linha extra.
                    </span>
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* ETAPA 4 */}
          {step === 4 && (
            <section className="p-5 sm:p-6 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F] space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-[#1E3A2F] pb-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    Etapa 4: Fechamento Financeiro e Condições Comerciais
                  </h3>
                  <p className="text-xs sm:text-sm text-[#94A89E] mt-1">
                    Aplique descontos, defina prazos de protocolo e formalize o pagamento.
                  </p>
                </div>
                <FileCheck2 className="w-5 h-5 text-[#D4AF37] shrink-0" />
              </div>

              {/* Financial Breakdown Banner */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-[#0B0F0D] border border-[#1E3A2F]">
                  <span className="block text-xs text-[#8FA59A]">Honorários Técnicos</span>
                  <span className="block font-mono text-lg font-semibold text-white tabular-nums mt-1">
                    {formatBRL(summary.servicesSubtotal)}
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-[#0B0F0D] border border-[#1E3A2F]">
                  <span className="block text-xs text-[#8FA59A]">
                    Despesas de Campo {proposal.expenses.embedInServices ? '(Embutidas)' : ''}
                  </span>
                  <span className="block font-mono text-lg font-semibold text-white tabular-nums mt-1">
                    {formatBRL(summary.expensesSubtotal)}
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-[#11261E] border border-[#D4AF37]/60">
                  <span className="block text-xs text-[#D4AF37]">Total Geral da Proposta</span>
                  <span className="block font-mono text-xl font-bold text-emerald-400 tabular-nums mt-1">
                    {formatBRL(summary.grandTotal)}
                  </span>
                </div>
              </div>

              {/* Discount & Validity */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                    Desconto Comercial
                  </label>
                  <div className="flex gap-2">
                    <div className="inline-flex rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] p-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateConditions({ discountType: 'amount' })}
                        className={`px-3 py-1.5 text-xs font-mono rounded ${
                          proposal.conditions.discountType === 'amount'
                            ? 'bg-emerald-500 text-[#0B0F0D] font-bold'
                            : 'text-[#8FA59A] hover:text-white'
                        }`}
                      >
                        R$
                      </button>
                      <button
                        type="button"
                        onClick={() => updateConditions({ discountType: 'percent' })}
                        className={`px-3 py-1.5 text-xs font-mono rounded ${
                          proposal.conditions.discountType === 'percent'
                            ? 'bg-emerald-500 text-[#0B0F0D] font-bold'
                            : 'text-[#8FA59A] hover:text-white'
                        }`}
                      >
                        %
                      </button>
                    </div>
                    <input
                      type="number"
                      min={0}
                      step={proposal.conditions.discountType === 'percent' ? 0.5 : 50}
                      value={proposal.conditions.discountValue || ''}
                      onChange={(e) =>
                        updateConditions({
                          discountValue: parseFloat(e.target.value) || 0,
                        })
                      }
                      placeholder="0"
                      className="w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  {summary.discountAmount > 0 && (
                    <p className="text-xs text-emerald-400 font-mono tabular-nums mt-1">
                      Desconto aplicado: -{formatBRL(summary.discountAmount)}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                    Validade da Proposta (dias)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={proposal.conditions.validityDays}
                    onChange={(e) =>
                      updateConditions({
                        validityDays: Math.max(1, parseInt(e.target.value, 10) || 15),
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Execution Deadline */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-medium text-[#B8C7BF]">
                    Prazo Estimado de Execução / Protocolo
                  </label>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      '20 dias úteis após entrega da documentação',
                      '30 dias úteis após entrega da documentação',
                      '45 dias úteis após levantamento de campo',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => updateConditions({ executionDeadline: preset })}
                        className="text-[11px] px-2 py-0.5 rounded bg-[#0B0F0D] border border-[#1E3A2F] text-[#8FA59A] hover:text-emerald-400 hover:border-emerald-500/40"
                      >
                        {preset.slice(0, 13)}...
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  value={proposal.conditions.executionDeadline}
                  onChange={(e) =>
                    updateConditions({ executionDeadline: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Payment Terms */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-medium text-[#B8C7BF]">
                    Forma de Pagamento
                  </label>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      '30% na assinatura do contrato, 40% no protocolo junto ao órgão/banco e 30% na conclusão/aprovação',
                      '50% na assinatura do contrato e 50% na entrega dos documentos certificados',
                      'À vista via Pix com 5% de desconto na contratação',
                    ].map((preset, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => updateConditions({ paymentTerms: preset })}
                        className="text-[11px] px-2 py-0.5 rounded bg-[#0B0F0D] border border-[#1E3A2F] text-[#8FA59A] hover:text-emerald-400 hover:border-emerald-500/40"
                      >
                        Modelo {i + 1}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={proposal.conditions.paymentTerms}
                  onChange={(e) => updateConditions({ paymentTerms: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Additional Notes */}
              <div>
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  Observações Comerciais Adicionais (opcional)
                </label>
                <textarea
                  rows={2}
                  value={proposal.conditions.generalNotes}
                  onChange={(e) => updateConditions({ generalNotes: e.target.value })}
                  placeholder="Informações complementares sobre logística, acesso à fazenda ou documentos pendentes..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white placeholder-[#5B7065] focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Final CTA row */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 border-t border-[#1E3A2F]">
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-emerald-300 bg-[#0B0F0D] border border-emerald-500/50 rounded-xl hover:bg-emerald-500/15 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  Salvar Proposta
                </button>
                <button
                  type="button"
                  onClick={handlePreviewPdf}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-[#0B0F0D] bg-[#D4AF37] rounded-xl hover:bg-[#e1be4a] transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  Gerar Proposta PDF / Visualizar Documento
                </button>
              </div>
            </section>
          )}

          {/* Step Navigation Footer */}
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((prev) => (prev > 1 ? ((prev - 1) as BuilderStep) : prev))}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg border border-[#1E3A2F] bg-[#0F1F18] text-[#C5D3CC] hover:text-white hover:border-emerald-500/40 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Etapa Anterior
            </button>

            {step < 4 && (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev < 4 ? ((prev + 1) as BuilderStep) : prev))}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-lg bg-[#10B981] text-[#0B0F0D] hover:bg-emerald-400 transition-colors"
              >
                Próxima Etapa
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right Sticky Live Summary Panel (4 cols) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-32 p-5 rounded-xl bg-[#0F1F18] border border-[#1E3A2F] space-y-4">
          <div className="flex items-center justify-between border-b border-[#1E3A2F] pb-3">
            <div>
              <span className="text-xs text-[#8FA59A]">Resumo em Tempo Real</span>
              <h3 className="font-display text-base font-semibold text-white">
                {proposal.producer.farmName.trim() || 'Propriedade não informada'}
              </h3>
            </div>
            <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
              {formatNumber(proposal.producer.areaHectares || 0, 1)} ha
            </span>
          </div>

          {/* Producer Snapshot */}
          <div className="text-xs space-y-1 text-[#9FB3A9]">
            <p className="truncate">
              <span className="text-[#6F877B]">Produtor:</span>{' '}
              <span className="text-white">
                {proposal.producer.producerName.trim() || '—'}
              </span>
            </p>
            {proposal.producer.municipalityUf.trim() && (
              <p className="truncate">
                <span className="text-[#6F877B]">Localização:</span>{' '}
                {proposal.producer.municipalityUf}
              </p>
            )}
            {proposal.producer.creditAmount > 0 && (
              <p className="font-mono tabular-nums text-[#D4AF37]">
                Crédito pretendido: {formatBRL(proposal.producer.creditAmount)}
              </p>
            )}
          </div>

          {/* Selected Services Mini-List */}
          <div className="border-t border-[#1E3A2F] pt-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#8FA59A]">
              <span>Serviços Selecionados</span>
              <span className="font-mono tabular-nums">{proposal.services.length}</span>
            </div>

            {proposal.services.length === 0 ? (
              <p className="text-xs text-[#6B8276] py-2">
                Nenhum serviço selecionado até o momento.
              </p>
            ) : (
              <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {proposal.services.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-start justify-between gap-2 text-xs pb-2 border-b border-[#1E3A2F]/50 last:border-0 last:pb-0"
                  >
                    <span className="text-[#D4E0DA] leading-snug">{s.name}</span>
                    <span className="font-mono font-medium text-white tabular-nums shrink-0">
                      {formatBRL(calculateServiceItemTotal(s, feeConfig))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Totals */}
          <div className="border-t border-[#1E3A2F] pt-3 space-y-2 text-xs">
            <div className="flex items-center justify-between text-[#9FB3A9]">
              <span>Subtotal Honorários</span>
              <span className="font-mono tabular-nums text-white">
                {formatBRL(summary.servicesSubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#9FB3A9]">
              <span>
                Despesas Operacionais{' '}
                {proposal.expenses.embedInServices ? '(Embutidas)' : ''}
              </span>
              <span className="font-mono tabular-nums text-white">
                {formatBRL(summary.expensesSubtotal)}
              </span>
            </div>
            {summary.discountAmount > 0 && (
              <div className="flex items-center justify-between text-emerald-400">
                <span>Desconto Comercial</span>
                <span className="font-mono tabular-nums">
                  -{formatBRL(summary.discountAmount)}
                </span>
              </div>
            )}

            <div className="pt-2.5 border-t border-[#1E3A2F] flex items-baseline justify-between">
              <span className="text-sm font-semibold text-white">Valor Total</span>
              <span className="font-mono text-xl font-bold text-[#D4AF37] tabular-nums">
                {formatBRL(summary.grandTotal)}
              </span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="pt-1 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg bg-[#0B0F0D] border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/15 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              Salvar
            </button>
            <button
              type="button"
              onClick={handlePreviewPdf}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg bg-[#10B981] text-[#0B0F0D] hover:bg-emerald-400 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              Proposta PDF
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
