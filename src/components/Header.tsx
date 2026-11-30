import React from 'react';
import {
  Building2,
  Calculator,
  FilePlus2,
  FolderKanban,
} from 'lucide-react';
import { AppTab, CompanySettings } from '../types';
import { BrandMark } from './BrandMark';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  savedCount: number;
  company: CompanySettings;
  isEditingExisting: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  savedCount,
  company,
  isEditingExisting,
}) => {
  const navItems: Array<{
    id: AppTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'builder',
      label: isEditingExisting ? 'Editando Orçamento' : 'Novo Orçamento',
      shortLabel: 'Orçamento',
      icon: <FilePlus2 className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'saved',
      label: 'Propostas Salvas',
      shortLabel: 'Propostas',
      icon: <FolderKanban className="w-4 h-4 shrink-0" />,
      badge: savedCount,
    },
    {
      id: 'fees',
      label: 'Tabela de Honorários & Taxas',
      shortLabel: 'Honorários',
      icon: <Calculator className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'company',
      label: 'Dados da Empresa (White-Label)',
      shortLabel: 'Empresa',
      icon: <Building2 className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#1E3A2F] bg-[#0B0F0D]/95 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Brand Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-3.5 border-b border-[#1E3A2F]/60">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandMark variant="dark" size={40} />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-display text-base sm:text-lg font-bold tracking-wide text-white uppercase truncate">
                  {company.tradeName || 'PROTERRA ENGENHARIA'}
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-medium tracking-wide text-[#D4AF37] border border-[#D4AF37]/40 bg-[#D4AF37]/10 rounded whitespace-nowrap shrink-0">
                  Protótipo Comercial
                </span>
              </div>
              <p className="text-xs text-[#94A89E] truncate mt-0.5">
                {company.subtitle}
              </p>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-4 text-xs text-[#8CA398] shrink-0">
            <span className="tabular-nums">{company.creaCompany}</span>
            <span aria-hidden="true" className="text-[#1E3A2F]">|</span>
            <span className="tabular-nums">{company.phone}</span>
          </div>
        </div>

        {/* Navigation Tabs Row */}
        <nav
          aria-label="Navegação Principal"
          className="flex items-center gap-1 sm:gap-2 overflow-x-auto py-2 -mx-1 px-1"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`group relative flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  isActive
                    ? 'bg-[#0F1F18] text-emerald-400 border border-[#10B981]/40'
                    : 'text-[#A3B5AC] hover:text-white hover:bg-[#0F1F18]/60 border border-transparent'
                }`}
              >
                <span className={isActive ? 'text-emerald-400' : 'text-[#738B7F] group-hover:text-emerald-300'}>
                  {item.icon}
                </span>
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.shortLabel}</span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`ml-0.5 px-1.5 py-0.5 text-[11px] font-mono tabular-nums rounded ${
                      isActive
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-[#152820] text-[#9BB0A5]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
