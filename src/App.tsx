import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { BudgetBuilder } from './components/BudgetBuilder';
import { CompanySettingsTab } from './components/CompanySettingsTab';
import { FeeScheduleTab } from './components/FeeScheduleTab';
import { Header } from './components/Header';
import { ProposalPdfModal } from './components/ProposalPdfModal';
import { SavedProposals } from './components/SavedProposals';
import {
  AppTab,
  CompanySettings,
  FeeScheduleConfig,
  Proposal,
  ProposalStatus,
} from './types';
import { generateNextProposalNumber } from './utils/calculations';
import {
  loadCompanySettings,
  loadFeeSchedule,
  loadProposals,
  saveCompanySettings,
  saveFeeSchedule,
  saveProposals,
} from './utils/storage';

function createEmptyProposal(
  existingProposals: Proposal[],
  feeConfig: FeeScheduleConfig
): Proposal {
  const now = new Date().toISOString();
  return {
    id: `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    number: generateNextProposalNumber(existingProposals),
    createdAt: now,
    updatedAt: now,
    status: 'Em Análise',
    producer: {
      producerName: '',
      cpfCnpj: '',
      whatsapp: '',
      farmName: '',
      municipalityUf: '',
      areaHectares: 150,
      registryInfo: '',
      creditAmount: 500000,
    },
    services: [],
    expenses: {
      travelKm: 0,
      travelRatePerKm: feeConfig.defaultTravelRatePerKm,
      fieldDays: 0,
      fieldDailyRate: feeConfig.defaultFieldDailyRate,
      artFee: feeConfig.defaultArtFee,
      emolumentsFee: 0,
      embedInServices: false,
    },
    conditions: {
      discountType: 'amount',
      discountValue: 0,
      executionDeadline: '30 dias úteis após entrega da documentação',
      paymentTerms:
        '30% na assinatura do contrato, 40% no protocolo junto ao órgão/banco e 30% na conclusão/aprovação',
      validityDays: 15,
      generalNotes: '',
    },
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('builder');
  const [proposals, setProposals] = useState<Proposal[]>(() => loadProposals());
  const [feeConfig, setFeeConfig] = useState<FeeScheduleConfig>(() => loadFeeSchedule());
  const [company, setCompany] = useState<CompanySettings>(() => loadCompanySettings());

  const [draftProposal, setDraftProposal] = useState<Proposal>(() =>
    createEmptyProposal(loadProposals(), loadFeeSchedule())
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pdfProposal, setPdfProposal] = useState<Proposal | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveProposals(proposals);
  }, [proposals]);

  useEffect(() => {
    saveFeeSchedule(feeConfig);
  }, [feeConfig]);

  useEffect(() => {
    saveCompanySettings(company);
  }, [company]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const notify = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const upsertProposal = (proposalToSave: Proposal): Proposal => {
    const now = new Date().toISOString();
    const exists = proposals.some((p) => p.id === proposalToSave.id);
    const finalized: Proposal = {
      ...proposalToSave,
      updatedAt: now,
    };

    if (exists) {
      setProposals((prev) =>
        prev.map((p) => (p.id === finalized.id ? finalized : p))
      );
      setEditingId(finalized.id);
      return finalized;
    } else {
      setProposals((prev) => [finalized, ...prev]);
      setEditingId(finalized.id);
      return finalized;
    }
  };

  const handleSaveProposal = (proposalToSave: Proposal) => {
    const saved = upsertProposal(proposalToSave);
    setDraftProposal(saved);
    notify(`Proposta ${saved.number} salva com sucesso.`);
  };

  const handleSaveAndPreviewPdf = (proposalToSave: Proposal) => {
    const saved = upsertProposal(proposalToSave);
    setDraftProposal(saved);
    setPdfProposal(saved);
  };

  const handleResetToNew = () => {
    setEditingId(null);
    setDraftProposal(createEmptyProposal(proposals, feeConfig));
    setActiveTab('builder');
  };

  const handleEditSavedProposal = (target: Proposal) => {
    const clone: Proposal = JSON.parse(JSON.stringify(target));
    setDraftProposal(clone);
    setEditingId(clone.id);
    setActiveTab('builder');
  };

  const handleDuplicateProposal = (target: Proposal) => {
    const now = new Date().toISOString();
    const cloned: Proposal = {
      ...(JSON.parse(JSON.stringify(target)) as Proposal),
      id: `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      number: generateNextProposalNumber(proposals),
      createdAt: now,
      updatedAt: now,
      status: 'Em Análise',
    };
    setProposals((prev) => [cloned, ...prev]);
    notify(`Proposta duplicada como ${cloned.number}.`);
  };

  const handleDeleteProposal = (id: string) => {
    setProposals((prev) => prev.filter((p) => p.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setDraftProposal(createEmptyProposal(proposals.filter((p) => p.id !== id), feeConfig));
    }
    notify('Proposta removida da carteira.');
  };

  const handleUpdateStatus = (id: string, status: ProposalStatus) => {
    setProposals((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status, updatedAt: new Date().toISOString() } : p
      )
    );
    if (draftProposal.id === id) {
      setDraftProposal((prev) => ({ ...prev, status }));
    }
    notify(`Status atualizado para "${status}".`);
  };

  return (
    <div className="print-root-shell min-h-screen flex flex-col bg-[#0B0F0D] text-[#E6ECE9]">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        savedCount={proposals.length}
        company={company}
        isEditingExisting={Boolean(editingId)}
      />

      <main className="no-print flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'builder' && (
          <BudgetBuilder
            proposal={draftProposal}
            feeConfig={feeConfig}
            isEditingExisting={Boolean(editingId)}
            onChangeProposal={setDraftProposal}
            onSaveProposal={handleSaveProposal}
            onSaveAndPreviewPdf={handleSaveAndPreviewPdf}
            onResetToNew={handleResetToNew}
          />
        )}

        {activeTab === 'saved' && (
          <SavedProposals
            proposals={proposals}
            feeConfig={feeConfig}
            onViewPdf={(p) => setPdfProposal(p)}
            onEditProposal={handleEditSavedProposal}
            onDuplicateProposal={handleDuplicateProposal}
            onDeleteProposal={handleDeleteProposal}
            onUpdateStatus={handleUpdateStatus}
            onCreateNew={handleResetToNew}
          />
        )}

        {activeTab === 'fees' && (
          <FeeScheduleTab
            feeConfig={feeConfig}
            onChangeFeeConfig={setFeeConfig}
            onNotify={notify}
          />
        )}

        {activeTab === 'company' && (
          <CompanySettingsTab
            company={company}
            onChangeCompany={setCompany}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="no-print border-t border-[#1E3A2F]/70 py-4 px-4 sm:px-6 lg:px-8 text-xs text-[#6F877B]">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            {company.tradeName} · {company.cnpj}
          </span>
          <span>
            Dados salvos localmente no navegador · Orçamentos & Propostas Técnicas
          </span>
        </div>
      </footer>

      {/* A4 Official Proposal PDF Preview Modal */}
      <ProposalPdfModal
        proposal={pdfProposal}
        feeConfig={feeConfig}
        company={company}
        onClose={() => setPdfProposal(null)}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-40 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#0F1F18] border border-emerald-500/60 text-sm text-white shadow-xl"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Fechar aviso"
            className="ml-1 text-[#8FA59A] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
