'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  Database,
  Droplets,
  FileBarChart2,
  GitCompare,
  Globe,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Search,
  X,
} from 'lucide-react';
import OverviewModule from '@/components/modules/OverviewModule';
import MapExplorerModule from '@/components/modules/MapExplorerModule';
import TimeSeriesLabModule from '@/components/modules/TimeSeriesLabModule';
import ChangeDetectionModule from '@/components/modules/ChangeDetectionModule';
import AgricultureWaterModule from '@/components/modules/AgricultureWaterModule';
import ScenesCatalogModule from '@/components/modules/ScenesCatalogModule';
import ReportsModule from '@/components/modules/ReportsModule';
import CommandPalette from '@/components/layout/CommandPalette';
import { GOVERNORATES, GovernorateId } from '@/lib/geo/syria';
import { LayerKey } from '@/lib/data/ramps';
import { ALL_MONTHS } from '@/lib/data/seed';
import { Lang, ModuleId, STRINGS, formatMonthLabel } from '@/lib/i18n';

const NAV_ITEMS: Array<{ id: ModuleId; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'explorer', icon: MapIcon },
  { id: 'timeseries', icon: Activity },
  { id: 'change', icon: GitCompare },
  { id: 'agriwater', icon: Droplets },
  { id: 'scenes', icon: Database },
  { id: 'reports', icon: FileBarChart2 },
];

export default function ConsoleApp() {
  const [lang, setLang] = useState<Lang>('en');
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [selectedDate, setSelectedDate] = useState<string>('2025-04');
  const [activeLayer, setActiveLayer] = useState<LayerKey>('ndvi');
  const [selectedGovId, setSelectedGovId] = useState<GovernorateId | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const t = STRINGS[lang];

  // Sync document dir & lang for full RTL mirroring
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  // Global Cmd-K / Ctrl-K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleLang = () => setLang((l) => (l === 'en' ? 'ar' : 'en'));

  const subtitleByModule: Record<ModuleId, string> = {
    overview: t.overview.subtitle,
    explorer: t.explorer.subtitle,
    timeseries: t.timeseries.subtitle,
    change: t.change.subtitle,
    agriwater: t.agriwater.subtitle,
    scenes: t.scenes.subtitle,
    reports: t.reports.subtitle,
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="min-h-screen w-full flex flex-col bg-[#070a0f] text-[#e6edf3] overflow-x-hidden"
      >
        {/* Persistent Amber Synthetic Data Banner (compact height for above-fold map presence) */}
        <div className="no-print sticky top-0 z-40 w-full bg-amber-950/90 border-b border-amber-500/35 text-amber-200 px-3 py-1 backdrop-blur-sm">
          <div className="flex items-center justify-center gap-2 text-[10.5px] font-medium tracking-[0.02em] text-center leading-tight">
            <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
            <span className="truncate">{t.banner}</span>
          </div>
        </div>

        <div className="flex-1 flex min-w-0 relative">
          {/* Desktop Sidebar */}
          <aside className="no-print hidden lg:flex lg:flex-col w-[228px] shrink-0 border-e border-white/[0.08] bg-[#0a0f17]/95 sticky top-[29px] h-[calc(100vh-29px)]">
            <div className="px-4 py-4 border-b border-white/[0.07]">
              <button
                type="button"
                onClick={() => setActiveModule('overview')}
                className="text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
              >
                <div className="text-[16px] font-semibold tracking-tight text-slate-50 leading-none">
                  {t.brand}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 truncate">
                  {lang === 'ar' ? 'رصد الأرض — سوريا' : 'Earth Observation · Syria'}
                </div>
              </button>
            </div>

            <nav aria-label="Primary modules" className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveModule(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      active
                        ? 'bg-cyan-500/15 text-cyan-100 border border-cyan-400/25'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-300' : 'text-slate-500'}`} />
                    <span className="truncate">{t.modules[item.id]}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-white/[0.07] space-y-2">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.08] text-[12px] text-slate-400 hover:text-slate-200 hover:border-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Search className="w-3.5 h-3.5 shrink-0" />
                  {t.commandHint}
                </span>
                <span className="font-data text-[10px] text-slate-500 px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08]">
                  ⌘K
                </span>
              </button>

              <button
                type="button"
                onClick={toggleLang}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.08] text-[12px] font-medium text-slate-200 hover:bg-white/[0.07] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Globe className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>{t.switchLang}</span>
              </button>
            </div>
          </aside>

          {/* Mobile Drawer */}
          <AnimatePresence>
            {mobileNavOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="no-print fixed inset-0 z-50 lg:hidden bg-black/70 backdrop-blur-sm flex"
                onClick={() => setMobileNavOpen(false)}
              >
                <motion.aside
                  initial={{ x: lang === 'ar' ? 260 : -260 }}
                  animate={{ x: 0 }}
                  exit={{ x: lang === 'ar' ? 260 : -260 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="w-[260px] max-w-[82vw] h-full bg-[#0a0f17] border-e border-white/10 p-4 flex flex-col"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between pb-4 border-b border-white/10">
                    <span className="text-[16px] font-semibold text-slate-50">{t.brand}</span>
                    <button
                      type="button"
                      onClick={() => setMobileNavOpen(false)}
                      aria-label="Close navigation"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/5"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <nav className="flex-1 py-3 space-y-1 overflow-y-auto">
                    {NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const active = activeModule === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveModule(item.id);
                            setMobileNavOpen(false);
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium ${
                            active
                              ? 'bg-cyan-500/15 text-cyan-100 border border-cyan-400/25'
                              : 'text-slate-300 hover:bg-white/5 border border-transparent'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{t.modules[item.id]}</span>
                        </button>
                      );
                    })}
                  </nav>
                  <button
                    type="button"
                    onClick={() => {
                      toggleLang();
                      setMobileNavOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-white/15 text-[13px] font-medium text-slate-100"
                  >
                    <Globe className="w-4 h-4 text-cyan-300" />
                    {t.switchLang}
                  </button>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Content Viewport */}
          <main className="flex-1 min-w-0 flex flex-col">
            {/* Compact Workspace Header */}
            <header className="no-print px-4 sm:px-5 pt-2.5 pb-2 border-b border-white/[0.07] bg-[#070a0f]">
              <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(true)}
                    aria-label="Open navigation"
                    className="lg:hidden p-1.5 rounded-lg border border-white/10 text-slate-300 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <Menu className="w-4 h-4" />
                  </button>
                  <div className="min-w-0 flex items-baseline gap-2.5 flex-wrap">
                    <h1 className="text-[20px] sm:text-[24px] leading-tight font-semibold tracking-tight text-slate-50 truncate">
                      {t.modules[activeModule]}
                    </h1>
                    <p className="text-[11.5px] text-slate-400 truncate hidden sm:block">
                      {subtitleByModule[activeModule]}
                    </p>
                  </div>
                </div>

                {/* Global Cross-Filter Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={t.govLabel}
                    value={selectedGovId ?? ''}
                    onChange={(e) =>
                      setSelectedGovId(e.target.value ? (e.target.value as GovernorateId) : null)
                    }
                    className="rounded-lg bg-[#0d121a] border border-white/[0.12] px-2.5 py-1.5 text-[12px] text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 max-w-[165px]"
                  >
                    <option value="">{t.regionAll}</option>
                    {GOVERNORATES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {lang === 'ar' ? g.nameAr : g.nameEn}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={t.dateLabel}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="rounded-lg bg-[#0d121a] border border-white/[0.12] px-2.5 py-1.5 text-[12px] font-data text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    {ALL_MONTHS.slice().reverse().map((ym) => (
                      <option key={ym} value={ym}>
                        {formatMonthLabel(ym, lang)}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setPaletteOpen(true)}
                    aria-label="Open command palette"
                    className="lg:hidden p-2 rounded-lg bg-[#0d121a] border border-white/[0.12] text-slate-300"
                  >
                    <Search className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleLang}
                    className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0d121a] border border-white/[0.12] text-[12px] text-slate-200 whitespace-nowrap"
                  >
                    <Globe className="w-3.5 h-3.5 text-cyan-300" />
                    {lang === 'en' ? 'AR' : 'EN'}
                  </button>
                </div>
              </div>
            </header>

            {/* Active Module Stage */}
            <div className="flex-1 px-4 sm:px-5 py-3">
              <div className="max-w-[1440px] mx-auto">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeModule}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {activeModule === 'overview' && (
                      <OverviewModule
                        lang={lang}
                        date={selectedDate}
                        layer={activeLayer}
                        selectedGovId={selectedGovId}
                        onSelectGov={setSelectedGovId}
                        onSelectLayer={setActiveLayer}
                        onNavigate={setActiveModule}
                      />
                    )}
                    {activeModule === 'explorer' && (
                      <MapExplorerModule
                        lang={lang}
                        date={selectedDate}
                        layer={activeLayer}
                        selectedGovId={selectedGovId}
                        onSelectGov={setSelectedGovId}
                        onSelectLayer={setActiveLayer}
                      />
                    )}
                    {activeModule === 'timeseries' && (
                      <TimeSeriesLabModule
                        lang={lang}
                        date={selectedDate}
                        selectedGovId={selectedGovId}
                        onSelectDate={setSelectedDate}
                      />
                    )}
                    {activeModule === 'change' && (
                      <ChangeDetectionModule
                        lang={lang}
                        layer={activeLayer}
                        selectedGovId={selectedGovId}
                        onSelectGov={setSelectedGovId}
                        onSelectLayer={setActiveLayer}
                      />
                    )}
                    {activeModule === 'agriwater' && (
                      <AgricultureWaterModule
                        lang={lang}
                        date={selectedDate}
                        selectedGovId={selectedGovId}
                        onSelectGov={setSelectedGovId}
                      />
                    )}
                    {activeModule === 'scenes' && (
                      <ScenesCatalogModule
                        lang={lang}
                        date={selectedDate}
                        layer={activeLayer}
                        selectedGovId={selectedGovId}
                        onSelectGov={setSelectedGovId}
                      />
                    )}
                    {activeModule === 'reports' && (
                      <ReportsModule
                        lang={lang}
                        date={selectedDate}
                        layer={activeLayer}
                        selectedGovId={selectedGovId}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </main>
        </div>

        {/* Cmd-K Command Palette */}
        {paletteOpen && (
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            lang={lang}
            onToggleLang={toggleLang}
            onNavigate={setActiveModule}
            onSelectGov={setSelectedGovId}
            onSelectLayer={setActiveLayer}
          />
        )}
      </div>
    </MotionConfig>
  );
}
