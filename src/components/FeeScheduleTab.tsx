import React, { useState } from 'react';
import { Banknote, Compass, Leaf, RotateCcw, Truck } from 'lucide-react';
import { DEFAULT_FEE_SCHEDULE, MODULE_METADATA } from '../data/defaults';
import {
  EnterprisePorte,
  FeeScheduleConfig,
  ServiceCatalogFee,
  ServiceModule,
} from '../types';
import { formatBRL, PORTE_LABELS } from '../utils/calculations';

interface FeeScheduleTabProps {
  feeConfig: FeeScheduleConfig;
  onChangeFeeConfig: (next: FeeScheduleConfig) => void;
  onNotify: (msg: string) => void;
}

export const FeeScheduleTab: React.FC<FeeScheduleTabProps> = ({
  feeConfig,
  onChangeFeeConfig,
  onNotify,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const updateService = (catalogId: string, patch: Partial<ServiceCatalogFee>) => {
    const current = feeConfig.services[catalogId];
    if (!current) return;
    onChangeFeeConfig({
      ...feeConfig,
      services: {
        ...feeConfig.services,
        [catalogId]: { ...current, ...patch },
      },
    });
  };

  const updateCarTier = (tierId: string, price: number) => {
    onChangeFeeConfig({
      ...feeConfig,
      carTiers: feeConfig.carTiers.map((t) =>
        t.id === tierId ? { ...t, price: Math.max(0, price) } : t
      ),
    });
  };

  const updateLarPorte = (porte: EnterprisePorte, price: number) => {
    onChangeFeeConfig({
      ...feeConfig,
      larPortePrices: {
        ...feeConfig.larPortePrices,
        [porte]: Math.max(0, price),
      },
    });
  };

  const handleRestoreDefaults = () => {
    onChangeFeeConfig(DEFAULT_FEE_SCHEDULE);
    setConfirmReset(false);
    onNotify('Tabela de honorários e taxas restaurada para os valores padrão.');
  };

  const modulesOrder: ServiceModule[] = ['fundiaria', 'ambiental', 'credito'];
  const moduleIcons: Record<ServiceModule, React.ReactNode> = {
    fundiaria: <Compass className="w-4 h-4 text-emerald-400" />,
    ambiental: <Leaf className="w-4 h-4 text-emerald-400" />,
    credito: <Banknote className="w-4 h-4 text-[#D4AF37]" />,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1E3A2F]">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
            Tabela de Honorários & Taxas Operacionais
          </h2>
          <p className="text-sm text-[#94A89E] mt-0.5">
            Todas as alterações são salvas automaticamente e aplicadas aos novos orçamentos.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#0F1F18] border border-[#1E3A2F] text-[#C5D3CC] hover:border-amber-500/50 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            Restaurar Padrões
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-950/40 border border-amber-500/50">
            <span className="text-xs text-amber-200">Restaurar tabela padrão?</span>
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-500 text-[#0B0F0D] hover:bg-amber-400"
            >
              Confirmar
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-2.5 py-1 text-xs rounded bg-[#0B0F0D] text-[#C5D3CC] hover:text-white"
            >
              Cancelar
            </button>
          </div>
        )}
      </div>

      {/* Operational Rates Card */}
      <section className="p-5 sm:p-6 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F] space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#1E3A2F] pb-3">
          <Truck className="w-4 h-4 text-emerald-400" />
          <h3 className="font-display text-base font-semibold text-white">
            Parâmetros de Despesas Operacionais & Taxas Padrão
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-[#9FB3A9] mb-1.5">
              Valor por km Rodado (R$/km)
            </label>
            <input
              type="number"
              min={0}
              step="0.1"
              value={feeConfig.defaultTravelRatePerKm}
              onChange={(e) =>
                onChangeFeeConfig({
                  ...feeConfig,
                  defaultTravelRatePerKm: parseFloat(e.target.value) || 0,
                })
              }
              className="w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs text-[#9FB3A9] mb-1.5">
              Diária de Equipe Técnica (R$)
            </label>
            <input
              type="number"
              min={0}
              step={25}
              value={feeConfig.defaultFieldDailyRate}
              onChange={(e) =>
                onChangeFeeConfig({
                  ...feeConfig,
                  defaultFieldDailyRate: parseFloat(e.target.value) || 0,
                })
              }
              className="w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs text-[#9FB3A9] mb-1.5">
              Taxa ART Padrão CREA (R$)
            </label>
            <input
              type="number"
              min={0}
              step={5}
              value={feeConfig.defaultArtFee}
              onChange={(e) =>
                onChangeFeeConfig({
                  ...feeConfig,
                  defaultArtFee: parseFloat(e.target.value) || 0,
                })
              }
              className="w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs text-[#9FB3A9] mb-1.5">
              Emolumentos Padrão (R$)
            </label>
            <input
              type="number"
              min={0}
              step={10}
              value={feeConfig.defaultEmolumentsFee}
              onChange={(e) =>
                onChangeFeeConfig({
                  ...feeConfig,
                  defaultEmolumentsFee: parseFloat(e.target.value) || 0,
                })
              }
              className="w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </section>

      {/* Services by Module */}
      {modulesOrder.map((mod) => {
        const meta = MODULE_METADATA[mod];
        const items = Object.values(feeConfig.services).filter((s) => s.module === mod);

        return (
          <section
            key={mod}
            className="p-5 sm:p-6 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E3A2F] pb-3">
              <div className="flex items-center gap-2.5">
                {moduleIcons[mod]}
                <h3 className="font-display text-base font-semibold text-white">
                  {meta.code} — {meta.title}
                </h3>
              </div>
              <span className="text-xs text-[#8FA59A]">{meta.agencies}</span>
            </div>

            <div className="space-y-3">
              {items.map((srv) => (
                <div
                  key={srv.catalogId}
                  className="p-4 rounded-xl bg-[#0B0F0D] border border-[#1E3A2F] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-white">{srv.name}</h4>
                    <p className="text-xs text-[#8FA59A] mt-0.5">{srv.unitLabel}</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0 lg:w-[540px]">
                    {(srv.calcType === 'geo_base_ha_vertices' ||
                      srv.calcType === 'base_plus_ha' ||
                      srv.calcType === 'fixed_qty') && (
                      <div>
                        <label className="block text-[11px] text-[#8FA59A] mb-1">
                          Valor Base (R$)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={50}
                          value={srv.basePrice}
                          onChange={(e) =>
                            updateService(srv.catalogId, {
                              basePrice: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    )}

                    {(srv.calcType === 'geo_base_ha_vertices' ||
                      srv.calcType === 'base_plus_ha' ||
                      srv.calcType === 'per_ha') && (
                      <div>
                        <label className="block text-[11px] text-[#8FA59A] mb-1">
                          Valor / Hectare (R$)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          value={srv.perHectare}
                          onChange={(e) =>
                            updateService(srv.catalogId, {
                              perHectare: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    )}

                    {srv.calcType === 'geo_base_ha_vertices' && (
                      <>
                        <div>
                          <label className="block text-[11px] text-[#8FA59A] mb-1">
                            Valor / Marco (R$)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={10}
                            value={srv.perVertex}
                            onChange={(e) =>
                              updateService(srv.catalogId, {
                                perVertex: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#8FA59A] mb-1">
                            Marcos Padrão (un)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={1}
                            value={srv.defaultVertices}
                            onChange={(e) =>
                              updateService(srv.catalogId, {
                                defaultVertices: parseInt(e.target.value, 10) || 0,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </>
                    )}

                    {srv.calcType === 'percent_credit_min' && (
                      <>
                        <div>
                          <label className="block text-[11px] text-[#8FA59A] mb-1">
                            Percentual Padrão (%)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="0.1"
                            value={srv.percentage}
                            onChange={(e) =>
                              updateService(srv.catalogId, {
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
                            value={srv.minPrice}
                            onChange={(e) =>
                              updateService(srv.catalogId, {
                                minPrice: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </>
                    )}

                    {srv.calcType === 'tiered_ha' && (
                      <div className="col-span-2 sm:col-span-4 text-xs text-emerald-400 flex items-center">
                        Configurado por faixas de área (ha) na tabela abaixo.
                      </div>
                    )}

                    {srv.calcType === 'porte_lar' && (
                      <div className="col-span-2 sm:col-span-4 text-xs text-emerald-400 flex items-center">
                        Configurado por porte do empreendimento na tabela abaixo.
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      {/* CAR Tiers + LAR Porte Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CAR Escalation Tiers */}
        <section className="p-5 sm:p-6 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F] space-y-4">
          <div className="border-b border-[#1E3A2F] pb-3">
            <h3 className="font-display text-base font-semibold text-white">
              Faixas Escalonadas do CAR (por Hectare)
            </h3>
            <p className="text-xs text-[#8FA59A] mt-0.5">
              Aplicado automaticamente no Cadastro Ambiental Rural conforme a área da fazenda.
            </p>
          </div>
          <div className="space-y-2.5">
            {feeConfig.carTiers.map((tier) => (
              <div
                key={tier.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#0B0F0D] border border-[#1E3A2F]"
              >
                <span className="text-xs font-medium text-[#DCE6E1]">{tier.label}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono text-[#7B9387]">R$</span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={tier.price}
                    onChange={(e) =>
                      updateCarTier(tier.id, parseFloat(e.target.value) || 0)
                    }
                    className="w-28 px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* LAR / LAU Porte Table */}
        <section className="p-5 sm:p-6 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F] space-y-4">
          <div className="border-b border-[#1E3A2F] pb-3">
            <h3 className="font-display text-base font-semibold text-white">
              Licenciamento Ambiental Rural (LAR / LAU) por Porte
            </h3>
            <p className="text-xs text-[#8FA59A] mt-0.5">
              Valores base sugeridos conforme enquadramento do empreendimento rural.
            </p>
          </div>
          <div className="space-y-2.5">
            {(Object.keys(PORTE_LABELS) as EnterprisePorte[]).map((porte) => (
              <div
                key={porte}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#0B0F0D] border border-[#1E3A2F]"
              >
                <span className="text-xs font-medium text-[#DCE6E1]">
                  {PORTE_LABELS[porte]}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono text-[#7B9387]">
                    {formatBRL(feeConfig.larPortePrices[porte])}
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={feeConfig.larPortePrices[porte]}
                    onChange={(e) =>
                      updateLarPorte(porte, parseFloat(e.target.value) || 0)
                    }
                    className="w-28 px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0F1F18] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
