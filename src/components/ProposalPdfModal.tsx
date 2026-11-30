import React, { useEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { Download, Loader2, MessageCircle, Printer, X } from 'lucide-react';
import { MODULE_METADATA } from '../data/defaults';
import {
  CompanySettings,
  FeeScheduleConfig,
  Proposal,
  SelectedServiceItem,
  ServiceModule,
} from '../types';
import {
  buildWhatsAppProposalUrl,
  calculateProposalSummary,
  formatBRL,
  formatDateBR,
  formatNumber,
  getDisplayedServiceTotal,
  PORTE_LABELS,
} from '../utils/calculations';
import { BrandMark } from './BrandMark';

interface ProposalPdfModalProps {
  proposal: Proposal | null;
  feeConfig: FeeScheduleConfig;
  company: CompanySettings;
  onClose: () => void;
}

export const ProposalPdfModal: React.FC<ProposalPdfModalProps> = ({
  proposal,
  feeConfig,
  company,
  onClose,
}) => {
  const sheetRef = useRef<HTMLElement | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    if (!proposal) return;
    setPdfError(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [proposal, onClose]);

  if (!proposal) return null;

  const summary = calculateProposalSummary(proposal, feeConfig);
  const whatsappUrl = buildWhatsAppProposalUrl(proposal, feeConfig, company);

  const issueDate = new Date(proposal.createdAt || Date.now());
  const validUntil = new Date(
    issueDate.getTime() + (proposal.conditions.validityDays || 15) * 86400000
  );

  const modulesOrder: ServiceModule[] = ['fundiaria', 'ambiental', 'credito'];
  const groupedServices = modulesOrder
    .map((mod) => ({
      module: mod,
      meta: MODULE_METADATA[mod],
      items: proposal.services.filter((s) => s.module === mod),
    }))
    .filter((group) => group.items.length > 0);

  const describeServiceSpec = (item: SelectedServiceItem): string => {
    switch (item.calcType) {
      case 'geo_base_ha_vertices':
        return `${formatNumber(item.hectares, 2)} ha · ${item.verticesCount} marcos geodésicos`;
      case 'base_plus_ha':
      case 'per_ha':
        return `${formatNumber(item.hectares, 2)} ha${item.quantity > 1 ? ` · ${item.quantity} un.` : ''}`;
      case 'tiered_ha':
        return `Área: ${formatNumber(item.hectares, 2)} ha${item.quantity > 1 ? ` · ${item.quantity} imóveis` : ''}`;
      case 'porte_lar':
        return `${PORTE_LABELS[item.porte]}`;
      case 'percent_credit_min':
        return `Base financiada: ${formatBRL(item.creditAmount)} · Honorário: ${formatNumber(item.percentage, 2)}%`;
      case 'fixed_qty':
        return item.quantity > 1 ? `Quantidade: ${item.quantity} un.` : 'Escopo técnico fechado';
      default:
        return '';
    }
  };

  const handleDownloadPdf = async () => {
    const element = sheetRef.current;
    if (!element || isGeneratingPdf) return;

    setIsGeneratingPdf(true);
    setPdfError(null);

    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FFFFFF',
        windowWidth: 960,
        logging: false,
        onclone: (clonedDoc) => {
          const clonedSheet = clonedDoc.getElementById('proposal-a4-document');
          if (clonedSheet) {
            clonedSheet.style.width = '794px';
            clonedSheet.style.maxWidth = '794px';
            clonedSheet.style.padding = '32px 36px';
            clonedSheet.style.margin = '0';
            clonedSheet.style.borderRadius = '0';
            clonedSheet.style.border = 'none';
            clonedSheet.style.boxShadow = 'none';
            clonedSheet.style.backgroundColor = '#FFFFFF';
          }
        },
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.96);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
      const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
      const margin = 6;
      const printableWidth = pageWidth - margin * 2;
      const printableHeight = pageHeight - margin * 2;

      const imgHeight = (canvas.height * printableWidth) / canvas.width;
      let heightLeft = imgHeight;
      let yOffset = margin;

      pdf.addImage(imgData, 'JPEG', margin, yOffset, printableWidth, imgHeight, undefined, 'FAST');
      heightLeft -= printableHeight;

      while (heightLeft > 2) {
        yOffset -= printableHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', margin, yOffset, printableWidth, imgHeight, undefined, 'FAST');
        heightLeft -= printableHeight;
      }

      const safeFarm = (proposal.producer.farmName || 'Proposta')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      const filename = `${proposal.number}_${safeFarm}.pdf`;

      const pdfBlob = pdf.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 4000);
    } catch {
      setPdfError(
        'Não foi possível gerar o arquivo PDF automaticamente. Utilize o botão "Imprimir" e selecione "Salvar como PDF".'
      );
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Proposta Comercial ${proposal.number}`}
      className="print-only-container fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm p-3 sm:p-6 lg:p-10"
    >
      {/* Top Action Bar (hidden when printing) */}
      <div className="no-print max-w-[900px] mx-auto mb-4 flex flex-col gap-2 bg-[#0F1F18] border border-[#1E3A2F] rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">
              Visualização Oficial da Proposta ({proposal.number})
            </p>
            <p className="text-xs text-[#94A89E]">
              Baixe o arquivo PDF diretamente ou utilize a impressão em folha A4.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#10B981] text-[#0B0F0D] hover:bg-emerald-400 disabled:opacity-70 disabled:cursor-wait transition-colors whitespace-nowrap"
            >
              {isGeneratingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Gerando PDF...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Baixar PDF
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#D4AF37] text-[#0B0F0D] hover:bg-[#e1be4a] transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Imprimir
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#0B0F0D] border border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/15 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Enviar Resumo no WhatsApp
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar visualização"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#1E3A2F] text-[#C5D3CC] hover:text-white hover:border-emerald-500/40 transition-colors"
            >
              <X className="w-4 h-4" />
              Fechar
            </button>
          </div>
        </div>

        {pdfError && (
          <p className="text-xs text-amber-300 bg-amber-950/40 border border-amber-500/40 rounded-lg px-3 py-2">
            {pdfError}
          </p>
        )}
      </div>

      {/* A4 Official Document Sheet */}
      <article
        id="proposal-a4-document"
        ref={sheetRef}
        className="print-a4-sheet max-w-[900px] mx-auto bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-200 p-6 sm:p-10 lg:p-12 space-y-6"
      >
        {/* Letterhead Header */}
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-[#0F2A1E]">
          <div className="flex items-start gap-3.5">
            <BrandMark variant="light" size={50} />
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-[#0F2A1E] uppercase">
                {company.companyName}
              </h1>
              <p className="text-xs font-medium text-[#9A7418] mt-0.5">
                {company.subtitle}
              </p>
              <div className="text-[11px] text-slate-600 mt-1.5 space-y-0.5">
                <p>
                  CNPJ: <span className="font-mono">{company.cnpj}</span> · Registro:{' '}
                  <span className="font-mono">{company.creaCompany}</span>
                </p>
                <p>{company.address}</p>
                <p>
                  Tel/WhatsApp: <span className="font-mono">{company.phone}</span> · E-mail:{' '}
                  {company.email}
                </p>
              </div>
            </div>
          </div>

          <div className="sm:text-right shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-200">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9A7418]">
              Proposta Técnica e Comercial
            </span>
            <p className="font-mono text-lg font-bold text-[#0F2A1E] tabular-nums mt-0.5">
              {proposal.number}
            </p>
            <div className="text-[11px] text-slate-600 mt-1 space-y-0.5 tabular-nums">
              <p>Emissão: {formatDateBR(issueDate.toISOString())}</p>
              <p>
                Validade: {proposal.conditions.validityDays} dias (até{' '}
                {formatDateBR(validUntil.toISOString())})
              </p>
            </div>
          </div>
        </header>

        {/* Producer & Property Information Grid */}
        <section className="print-break-inside-avoid rounded-lg border border-slate-300 bg-slate-50/70 p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F2A1E] border-b border-slate-200 pb-2 mb-3">
            Identificação do Produtor Rural e da Propriedade
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-2.5 text-xs">
            <div className="sm:col-span-2">
              <span className="block text-[10px] uppercase tracking-wide text-slate-500">
                Produtor Rural / Razão Social
              </span>
              <span className="font-semibold text-slate-900">
                {proposal.producer.producerName}
              </span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wide text-slate-500">
                CPF / CNPJ
              </span>
              <span className="font-mono text-slate-800 tabular-nums">
                {proposal.producer.cpfCnpj || 'Não informado'}
              </span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wide text-slate-500">
                Propriedade / Fazenda
              </span>
              <span className="font-semibold text-slate-900">
                {proposal.producer.farmName}
              </span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wide text-slate-500">
                Município / UF
              </span>
              <span className="text-slate-800">
                {proposal.producer.municipalityUf || 'Não informado'}
              </span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wide text-slate-500">
                Área Total da Propriedade
              </span>
              <span className="font-mono font-bold text-[#0F2A1E] tabular-nums">
                {formatNumber(proposal.producer.areaHectares, 2)} ha
              </span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wide text-slate-500">
                WhatsApp / Contato
              </span>
              <span className="font-mono text-slate-800 tabular-nums">
                {proposal.producer.whatsapp}
              </span>
            </div>
            <div className={proposal.producer.creditAmount > 0 ? '' : 'sm:col-span-2'}>
              <span className="block text-[10px] uppercase tracking-wide text-slate-500">
                CAR / Matrícula / INCRA
              </span>
              <span className="text-slate-800">
                {proposal.producer.registryInfo || 'A apresentar'}
              </span>
            </div>
            {proposal.producer.creditAmount > 0 && (
              <div>
                <span className="block text-[10px] uppercase tracking-wide text-slate-500">
                  Crédito Rural Pretendido
                </span>
                <span className="font-mono font-bold text-[#9A7418] tabular-nums">
                  {formatBRL(proposal.producer.creditAmount)}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Detailed Technical Services Table Grouped by Area */}
        <section className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F2A1E] border-b border-slate-300 pb-1.5">
            Escopo dos Serviços Técnicos Contratados
          </h2>

          <div className="space-y-4">
            {groupedServices.map((group) => (
              <div key={group.module} className="print-break-inside-avoid">
                <div className="flex items-center justify-between bg-[#0F2A1E] text-white px-3.5 py-2 rounded-t-md">
                  <span className="text-xs font-semibold tracking-wide">
                    {group.meta.code} — {group.meta.title}
                  </span>
                  <span className="text-[11px] text-emerald-200/90">
                    {group.meta.agencies}
                  </span>
                </div>

                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-300">
                      <th className="text-left font-semibold py-2 px-3">
                        Serviço / Especificação Técnica
                      </th>
                      <th className="text-left font-semibold py-2 px-3 w-44">
                        Parâmetros
                      </th>
                      <th className="text-right font-semibold py-2 px-3 w-32">
                        Honorários
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.items.map((item) => {
                      const displayedPrice = getDisplayedServiceTotal(
                        item,
                        proposal,
                        feeConfig
                      );
                      return (
                        <tr
                          key={item.id}
                          className="border-b border-slate-200 last:border-b-0 align-top"
                        >
                          <td className="py-2.5 px-3">
                            <p className="font-semibold text-slate-900">{item.name}</p>
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              {item.description}
                            </p>
                            {item.notes && (
                              <p className="text-[11px] text-[#0F2A1E] font-medium mt-1">
                                Obs.: {item.notes}
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-slate-700">
                            {describeServiceSpec(item)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatBRL(displayedPrice)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </section>

        {/* Field Operational Expenses (when itemized) */}
        {!proposal.expenses.embedInServices && summary.expensesSubtotal > 0 && (
          <section className="print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F2A1E] border-b border-slate-300 pb-1.5 mb-2.5">
              Despesas Operacionais de Campo, Taxas e Emolumentos
            </h2>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <tbody>
                {proposal.expenses.travelKm > 0 && (
                  <tr className="border-b border-slate-200">
                    <td className="py-2 px-3 text-slate-800">
                      Deslocamento Técnico ({formatNumber(proposal.expenses.travelKm, 0)} km ×{' '}
                      {formatBRL(proposal.expenses.travelRatePerKm)}/km)
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-medium text-slate-900 tabular-nums w-32">
                      {formatBRL(summary.travelTotal)}
                    </td>
                  </tr>
                )}
                {proposal.expenses.fieldDays > 0 && (
                  <tr className="border-b border-slate-200">
                    <td className="py-2 px-3 text-slate-800">
                      Diárias de Equipe Técnica / Topografia ({proposal.expenses.fieldDays}{' '}
                      {proposal.expenses.fieldDays === 1 ? 'diária' : 'diárias'} ×{' '}
                      {formatBRL(proposal.expenses.fieldDailyRate)})
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-medium text-slate-900 tabular-nums w-32">
                      {formatBRL(summary.dailyTotal)}
                    </td>
                  </tr>
                )}
                {proposal.expenses.artFee > 0 && (
                  <tr className="border-b border-slate-200">
                    <td className="py-2 px-3 text-slate-800">
                      Taxa de ART (Anotação de Responsabilidade Técnica — CREA)
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-medium text-slate-900 tabular-nums w-32">
                      {formatBRL(proposal.expenses.artFee)}
                    </td>
                  </tr>
                )}
                {proposal.expenses.emolumentsFee > 0 && (
                  <tr>
                    <td className="py-2 px-3 text-slate-800">
                      Emolumentos e Taxas de Protocolo
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-medium text-slate-900 tabular-nums w-32">
                      {formatBRL(proposal.expenses.emolumentsFee)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>
        )}

        {/* Financial Consolidation Box */}
        <section className="print-break-inside-avoid flex flex-col sm:flex-row justify-between items-stretch gap-4">
          <div className="flex-1 rounded-lg border border-slate-300 p-4 text-xs space-y-2">
            <h3 className="font-bold uppercase tracking-wider text-[#0F2A1E]">
              Condições Comerciais e Pagamento
            </h3>
            <p>
              <span className="font-semibold text-slate-800">Prazo de Execução:</span>{' '}
              {proposal.conditions.executionDeadline}
            </p>
            <p>
              <span className="font-semibold text-slate-800">Forma de Pagamento:</span>{' '}
              {proposal.conditions.paymentTerms}
            </p>
            <p>
              <span className="font-semibold text-slate-800">Chave Pix:</span>{' '}
              <span className="font-mono text-slate-900">{company.pixKey}</span>
            </p>
            <p className="text-[11px] text-slate-600">{company.bankDetails}</p>
            {proposal.conditions.generalNotes && (
              <p className="text-[11px] text-slate-700 pt-1 border-t border-slate-200">
                <span className="font-semibold">Notas da Proposta:</span>{' '}
                {proposal.conditions.generalNotes}
              </p>
            )}
          </div>

          <div className="sm:w-72 rounded-lg border-2 border-[#0F2A1E] bg-[#F7FAF8] p-4 flex flex-col justify-between space-y-2 text-xs">
            <div className="space-y-1.5">
              {!proposal.expenses.embedInServices ? (
                <>
                  <div className="flex justify-between text-slate-700">
                    <span>Subtotal Honorários</span>
                    <span className="font-mono tabular-nums">
                      {formatBRL(summary.servicesSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-700">
                    <span>Despesas / Taxas</span>
                    <span className="font-mono tabular-nums">
                      {formatBRL(summary.expensesSubtotal)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-slate-700">
                  <span>Subtotal Serviços (despesas inclusas)</span>
                  <span className="font-mono tabular-nums">
                    {formatBRL(summary.grossTotal)}
                  </span>
                </div>
              )}

              {summary.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Desconto Comercial</span>
                  <span className="font-mono tabular-nums">
                    -{formatBRL(summary.discountAmount)}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-2.5 border-t border-[#0F2A1E]/25">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#9A7418]">
                Investimento Total da Proposta
              </span>
              <span className="block font-mono text-2xl font-bold text-[#0F2A1E] tabular-nums mt-0.5">
                {formatBRL(summary.grandTotal)}
              </span>
            </div>
          </div>
        </section>

        {/* General Terms */}
        <section className="print-break-inside-avoid border-t border-slate-200 pt-3">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
            Termos Gerais e Considerações Técnicas
          </h3>
          <p className="text-[10.5px] leading-relaxed text-slate-600 whitespace-pre-line">
            {company.generalTerms}
          </p>
        </section>

        {/* Signatures */}
        <footer className="print-break-inside-avoid pt-8 grid grid-cols-1 sm:grid-cols-2 gap-10 text-center text-xs">
          <div className="pt-2">
            <div className="border-t border-slate-500 pt-2">
              <p className="font-bold text-[#0F2A1E]">{company.technicalLeadName}</p>
              <p className="text-[11px] text-slate-600">{company.technicalLeadTitle}</p>
              <p className="font-mono text-[10px] text-slate-500 mt-0.5">
                {company.technicalLeadCrea}
              </p>
            </div>
          </div>

          <div className="pt-2">
            <div className="border-t border-slate-500 pt-2">
              <p className="font-bold text-slate-900">{proposal.producer.producerName}</p>
              <p className="text-[11px] text-slate-600">
                Contratante · {proposal.producer.farmName}
              </p>
              <p className="font-mono text-[10px] text-slate-500 mt-0.5">
                {proposal.producer.cpfCnpj || 'CPF/CNPJ: ____________________'}
              </p>
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
};
