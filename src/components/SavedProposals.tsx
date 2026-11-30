import React, { useMemo, useState } from 'react';
import {
  Copy,
  Edit3,
  FilePlus2,
  FileText,
  Search,
  Trash2,
} from 'lucide-react';
import { MODULE_METADATA } from '../data/defaults';
import { FeeScheduleConfig, Proposal, ProposalStatus } from '../types';
import {
  calculateProposalSummary,
  formatBRL,
  formatDateBR,
  formatNumber,
} from '../utils/calculations';

interface SavedProposalsProps {
  proposals: Proposal[];
  feeConfig: FeeScheduleConfig;
  onViewPdf: (proposal: Proposal) => void;
  onEditProposal: (proposal: Proposal) => void;
  onDuplicateProposal: (proposal: Proposal) => void;
  onDeleteProposal: (id: string) => void;
  onUpdateStatus: (id: string, status: ProposalStatus) => void;
  onCreateNew: () => void;
}

const ALL_STATUSES: ProposalStatus[] = [
  'Em Análise',
  'Aprovada',
  'Em Execução',
  'Concluída',
  'Recusada',
];

const STATUS_BUTTON_STYLES: Record<ProposalStatus, { active: string; text: string }> = {
  'Em Análise': {
    active: 'bg-amber-500/20 text-amber-300 border-amber-500/60',
    text: 'text-amber-300',
  },
  Aprovada: {
    active: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60',
    text: 'text-emerald-400',
  },
  'Em Execução': {
    active: 'bg-sky-500/20 text-sky-300 border-sky-500/60',
    text: 'text-sky-300',
  },
  Concluída: {
    active: 'bg-[#D4AF37]/20 text-[#D4AF37] border-[#D4AF37]/60',
    text: 'text-[#D4AF37]',
  },
  Recusada: {
    active: 'bg-rose-500/20 text-rose-300 border-rose-500/60',
    text: 'text-rose-400',
  },
};

export const SavedProposals: React.FC<SavedProposalsProps> = ({
  proposals,
  feeConfig,
  onViewPdf,
  onEditProposal,
  onDuplicateProposal,
  onDeleteProposal,
  onUpdateStatus,
  onCreateNew,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todas' | ProposalStatus>('Todas');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const metrics = useMemo(() => {
    let totalPipeline = 0;
    let activeApprovedValue = 0;
    let totalHectares = 0;

    for (const p of proposals) {
      const sum = calculateProposalSummary(p, feeConfig);
      totalPipeline += sum.grandTotal;
      totalHectares += p.producer.areaHectares || 0;
      if (p.status === 'Aprovada' || p.status === 'Em Execução' || p.status === 'Concluída') {
        activeApprovedValue += sum.grandTotal;
      }
    }

    return {
      count: proposals.length,
      totalPipeline,
      activeApprovedValue,
      totalHectares,
    };
  }, [proposals, feeConfig]);

  const filteredProposals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return proposals.filter((p) => {
      const matchesStatus = statusFilter === 'Todas' || p.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        p.producer.producerName.toLowerCase().includes(q) ||
        p.producer.farmName.toLowerCase().includes(q) ||
        p.number.toLowerCase().includes(q) ||
        p.producer.municipalityUf.toLowerCase().includes(q)
      );
    });
  }, [proposals, searchQuery, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1E3A2F]">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
            Propostas Salvas & Carteira Comercial
          </h2>
          <p className="text-sm text-[#94A89E] mt-0.5">
            Consulte orçamentos emitidos, atualize o status com um clique e gere documentos em PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#10B981] text-[#0B0F0D] hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          Novo Orçamento
        </button>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F]">
          <span className="block text-xs text-[#8FA59A]">Propostas Emitidas</span>
          <span className="block font-mono text-2xl font-bold text-white tabular-nums mt-1">
            {metrics.count}
          </span>
        </div>
        <div className="p-4 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F]">
          <span className="block text-xs text-[#8FA59A]">Volume Total Orçado</span>
          <span className="block font-mono text-xl sm:text-2xl font-bold text-[#D4AF37] tabular-nums mt-1">
            {formatBRL(metrics.totalPipeline)}
          </span>
        </div>
        <div className="p-4 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F]">
          <span className="block text-xs text-[#8FA59A]">Aprovadas / Em Execução</span>
          <span className="block font-mono text-xl sm:text-2xl font-bold text-emerald-400 tabular-nums mt-1">
            {formatBRL(metrics.activeApprovedValue)}
          </span>
        </div>
        <div className="p-4 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F]">
          <span className="block text-xs text-[#8FA59A]">Área Total Atendida</span>
          <span className="block font-mono text-xl sm:text-2xl font-bold text-white tabular-nums mt-1">
            {formatNumber(metrics.totalHectares, 0)} ha
          </span>
        </div>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 rounded-xl bg-[#0F1F18]/50 border border-[#1E3A2F]">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#738B7F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por produtor, fazenda, município ou número..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-white placeholder-[#5B7065] focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {(['Todas', ...ALL_STATUSES] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-500 text-[#0B0F0D] border-emerald-500 font-semibold'
                    : 'bg-[#0B0F0D] text-[#9FB3A9] border-[#1E3A2F] hover:text-white hover:border-emerald-500/40'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>
      </div>

      {/* Proposals List */}
      {filteredProposals.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-[#0F1F18]/40 border border-dashed border-[#1E3A2F]">
          <p className="text-base font-medium text-white">
            Nenhuma proposta encontrada para os filtros atuais.
          </p>
          <p className="text-sm text-[#8FA59A] mt-1">
            Limpe a busca ou crie um novo orçamento técnico.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredProposals.map((proposal) => {
            const summary = calculateProposalSummary(proposal, feeConfig);
            const uniqueModules = Array.from(
              new Set(proposal.services.map((s) => MODULE_METADATA[s.module].title))
            );
            const isDeleting = confirmDeleteId === proposal.id;

            return (
              <article
                key={proposal.id}
                className="p-5 rounded-xl bg-[#0F1F18]/70 border border-[#1E3A2F] hover:border-emerald-500/40 transition-colors space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* Left: Identity & Scope */}
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#8FA59A]">
                      <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">
                        {proposal.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Emitida em {formatDateBR(proposal.createdAt)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${STATUS_BUTTON_STYLES[proposal.status].text}`}>
                        {proposal.status}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-white">
                      {proposal.producer.producerName}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#B8C7BF]">
                      <span className="font-medium text-emerald-300">
                        {proposal.producer.farmName}
                      </span>
                      {proposal.producer.municipalityUf && (
                        <>
                          <span aria-hidden="true" className="text-[#345446]">·</span>
                          <span>{proposal.producer.municipalityUf}</span>
                        </>
                      )}
                      <span aria-hidden="true" className="text-[#345446]">·</span>
                      <span className="font-mono tabular-nums">
                        {formatNumber(proposal.producer.areaHectares, 1)} ha
                      </span>
                      {proposal.producer.creditAmount > 0 && (
                        <>
                          <span aria-hidden="true" className="text-[#345446]">·</span>
                          <span className="font-mono tabular-nums text-[#D4AF37]">
                            Crédito: {formatBRL(proposal.producer.creditAmount)}
                          </span>
                        </>
                      )}
                    </div>

                    <p className="text-xs text-[#8FA59A]">
                      {proposal.services.length}{' '}
                      {proposal.services.length === 1 ? 'serviço técnico' : 'serviços técnicos'}{' '}
                      ({uniqueModules.join(' / ') || 'Sem módulos'})
                    </p>
                  </div>

                  {/* Right: Financial Summary */}
                  <div className="flex flex-row lg:flex-col items-baseline lg:items-end justify-between gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#1E3A2F] shrink-0">
                    <span className="text-xs text-[#8FA59A]">Valor Total da Proposta</span>
                    <span className="font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
                      {formatBRL(summary.grandTotal)}
                    </span>
                  </div>
                </div>

                {/* 1-Click Status Switcher + Action Buttons */}
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-3 border-t border-[#1E3A2F]/80">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] text-[#7B9387] mr-1">Status:</span>
                    {ALL_STATUSES.map((st) => {
                      const isCurrent = proposal.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onUpdateStatus(proposal.id, st)}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap ${
                            isCurrent
                              ? STATUS_BUTTON_STYLES[st].active
                              : 'bg-[#0B0F0D] text-[#8FA59A] border-[#1E3A2F] hover:text-white hover:border-[#2E5445]'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => onViewPdf(proposal)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#10B981] text-[#0B0F0D] hover:bg-emerald-400 transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Visualizar PDF
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditProposal(proposal)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-[#DCE6E1] hover:border-emerald-500/40 hover:text-white transition-colors whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => onDuplicateProposal(proposal)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-[#DCE6E1] hover:border-emerald-500/40 hover:text-white transition-colors whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Duplicar
                    </button>

                    {!isDeleting ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(proposal.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#0B0F0D] border border-[#1E3A2F] text-[#9FB3A9] hover:border-rose-500/50 hover:text-rose-300 transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Excluir
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-950/50 border border-rose-500/50">
                        <span className="text-[11px] text-rose-200">Confirmar?</span>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProposal(proposal.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-0.5 text-[11px] font-semibold rounded bg-rose-500 text-white hover:bg-rose-400"
                        >
                          Sim
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-0.5 text-[11px] rounded bg-[#0B0F0D] text-[#C5D3CC] hover:text-white"
                        >
                          Não
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
