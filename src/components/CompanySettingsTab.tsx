import React, { useState } from 'react';
import { Building2, RotateCcw } from 'lucide-react';
import { DEFAULT_COMPANY_SETTINGS } from '../data/defaults';
import { CompanySettings } from '../types';
import { formatCpfCnpjMask, formatPhoneMask } from '../utils/calculations';
import { BrandMark } from './BrandMark';

interface CompanySettingsTabProps {
  company: CompanySettings;
  onChangeCompany: (next: CompanySettings) => void;
  onNotify: (msg: string) => void;
}

export const CompanySettingsTab: React.FC<CompanySettingsTabProps> = ({
  company,
  onChangeCompany,
  onNotify,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const update = (patch: Partial<CompanySettings>) => {
    onChangeCompany({ ...company, ...patch });
  };

  const handleRestoreDefaults = () => {
    onChangeCompany(DEFAULT_COMPANY_SETTINGS);
    setConfirmReset(false);
    onNotify('Dados da empresa restaurados para o padrão Proterra Engenharia.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1E3A2F]">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
            Dados da Empresa (Configuração White-Label)
          </h2>
          <p className="text-sm text-[#94A89E] mt-0.5">
            Personalize o cabeçalho institucional, responsável técnico, chave Pix e termos das propostas em PDF.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#0F1F18] border border-[#1E3A2F] text-[#C5D3CC] hover:border-amber-500/50 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            Restaurar Padrão Proterra
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-950/40 border border-amber-500/50">
            <span className="text-xs text-amber-200">Restaurar dados padrão?</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Columns (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Institutional Identity */}
          <section className="p-5 sm:p-6 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F] space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#1E3A2F] pb-3">
              <Building2 className="w-4 h-4 text-emerald-400" />
              <h3 className="font-display text-base font-semibold text-white">
                Identidade Institucional & Contato
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  Nome da Marca / Cabeçalho (App)
                </label>
                <input
                  type="text"
                  value={company.tradeName}
                  onChange={(e) => update({ tradeName: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  Razão Social (Documento PDF)
                </label>
                <input
                  type="text"
                  value={company.companyName}
                  onChange={(e) => update({ companyName: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  Subtítulo / Especialidades
                </label>
                <input
                  type="text"
                  value={company.subtitle}
                  onChange={(e) => update({ subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  CNPJ
                </label>
                <input
                  type="text"
                  value={company.cnpj}
                  onChange={(e) => update({ cnpj: formatCpfCnpjMask(e.target.value) })}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  Registro Jurídico (CREA Empresa)
                </label>
                <input
                  type="text"
                  value={company.creaCompany}
                  onChange={(e) => update({ creaCompany: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  Telefone / WhatsApp Comercial
                </label>
                <input
                  type="text"
                  value={company.phone}
                  onChange={(e) => update({ phone: formatPhoneMask(e.target.value) })}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  E-mail Corporativo
                </label>
                <input
                  type="email"
                  value={company.email}
                  onChange={(e) => update({ email: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  Endereço Completo
                </label>
                <input
                  type="text"
                  value={company.address}
                  onChange={(e) => update({ address: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </section>

          {/* Technical Lead & Banking */}
          <section className="p-5 sm:p-6 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F] space-y-4">
            <h3 className="font-display text-base font-semibold text-white border-b border-[#1E3A2F] pb-3">
              Responsável Técnico, Dados Bancários e Termos
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  Nome do Responsável Técnico
                </label>
                <input
                  type="text"
                  value={company.technicalLeadName}
                  onChange={(e) => update({ technicalLeadName: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  Registro Profissional (CREA / CFT)
                </label>
                <input
                  type="text"
                  value={company.technicalLeadCrea}
                  onChange={(e) => update({ technicalLeadCrea: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  Título / Credenciamento
                </label>
                <input
                  type="text"
                  value={company.technicalLeadTitle}
                  onChange={(e) => update({ technicalLeadTitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D4AF37] mb-1.5">
                  Chave Pix para Recebimento
                </label>
                <input
                  type="text"
                  value={company.pixKey}
                  onChange={(e) => update({ pixKey: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg bg-[#0B0F0D] border border-[#D4AF37]/40 text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  Dados Bancários (Agência / Conta)
                </label>
                <input
                  type="text"
                  value={company.bankDetails}
                  onChange={(e) => update({ bankDetails: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#B8C7BF] mb-1.5">
                  Termos Gerais da Proposta (Exibidos no Rodapé do PDF)
                </label>
                <textarea
                  rows={5}
                  value={company.generalTerms}
                  onChange={(e) => update({ generalTerms: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs leading-relaxed rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Live White-Label Letterhead Preview (4 cols) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-32 space-y-3">
          <span className="block text-xs font-medium text-[#94A89E]">
            Prévia do Timbre no Documento A4
          </span>
          <div className="rounded-xl bg-white text-slate-900 p-5 border border-slate-300 shadow-lg space-y-4">
            <div className="flex items-start gap-3 pb-4 border-b-2 border-[#0F2A1E]">
              <BrandMark variant="light" size={42} />
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#0F2A1E] uppercase leading-tight">
                  {company.companyName || 'Sua Empresa de Engenharia'}
                </p>
                <p className="text-[10.5px] font-medium text-[#9A7418] mt-0.5">
                  {company.subtitle}
                </p>
              </div>
            </div>

            <div className="text-[11px] text-slate-600 space-y-1">
              <p>
                <span className="font-semibold text-slate-800">CNPJ:</span>{' '}
                <span className="font-mono">{company.cnpj}</span>
              </p>
              <p>
                <span className="font-semibold text-slate-800">Registro:</span>{' '}
                <span className="font-mono">{company.creaCompany}</span>
              </p>
              <p>{company.address}</p>
              <p className="font-mono">
                {company.phone} · {company.email}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200 text-[11px]">
              <p className="font-semibold text-[#0F2A1E]">
                {company.technicalLeadName}
              </p>
              <p className="text-slate-600">{company.technicalLeadTitle}</p>
              <p className="font-mono text-slate-500 mt-0.5">
                {company.technicalLeadCrea}
              </p>
            </div>

            <div className="p-2.5 rounded bg-slate-100 text-[10.5px] text-slate-700">
              <span className="font-semibold block text-[#0F2A1E]">Pix configurado:</span>
              <span className="font-mono break-all">{company.pixKey}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
