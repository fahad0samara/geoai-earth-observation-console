'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Layers, MapPin, Navigation, Search, X } from 'lucide-react';
import { GOVERNORATES, GovernorateId } from '@/lib/geo/syria';
import { LayerKey } from '@/lib/data/ramps';
import { Lang, ModuleId, STRINGS } from '@/lib/i18n';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  onToggleLang: () => void;
  onNavigate: (m: ModuleId) => void;
  onSelectGov: (id: GovernorateId | null) => void;
  onSelectLayer: (l: LayerKey) => void;
}

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  action: () => void;
}

const MODULE_IDS: ModuleId[] = [
  'overview',
  'explorer',
  'timeseries',
  'change',
  'agriwater',
  'scenes',
  'reports',
];

const LAYER_IDS: LayerKey[] = [
  'trueColor',
  'ndvi',
  'ndwi',
  'lst',
  'rainfall',
  'soilMoisture',
];

export default function CommandPalette({
  open,
  onClose,
  lang,
  onToggleLang,
  onNavigate,
  onSelectGov,
  onSelectLayer,
}: CommandPaletteProps) {
  const t = STRINGS[lang];
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = [];

    for (const m of MODULE_IDS) {
      list.push({
        id: `mod-${m}`,
        group: lang === 'ar' ? 'الوحدات' : 'Modules',
        label: t.modules[m],
        icon: <Navigation className="w-3.5 h-3.5 text-cyan-400" />,
        action: () => onNavigate(m),
      });
    }

    for (const l of LAYER_IDS) {
      list.push({
        id: `layer-${l}`,
        group: lang === 'ar' ? 'الطبقات' : 'Layers',
        label: t.layers[l],
        sublabel: t.layerDesc[l],
        icon: <Layers className="w-3.5 h-3.5 text-emerald-400" />,
        action: () => onSelectLayer(l),
      });
    }

    list.push({
      id: 'gov-all',
      group: lang === 'ar' ? 'المحافظات' : 'Governorates',
      label: t.regionAll,
      icon: <MapPin className="w-3.5 h-3.5 text-slate-300" />,
      action: () => onSelectGov(null),
    });

    for (const g of GOVERNORATES) {
      list.push({
        id: `gov-${g.id}`,
        group: lang === 'ar' ? 'المحافظات' : 'Governorates',
        label: `${lang === 'ar' ? g.nameAr : g.nameEn}`,
        sublabel: `${lang === 'ar' ? g.nameEn : g.nameAr} · ${g.code}`,
        icon: <MapPin className="w-3.5 h-3.5 text-amber-300" />,
        action: () => onSelectGov(g.id),
      });
    }

    list.push({
      id: 'lang-toggle',
      group: lang === 'ar' ? 'إجراءات' : 'Actions',
      label: lang === 'ar' ? 'Switch to English (LTR)' : 'التبديل إلى العربية (RTL)',
      icon: <Globe className="w-3.5 h-3.5 text-cyan-300" />,
      action: onToggleLang,
    });

    return list;
  }, [lang, t, onNavigate, onSelectGov, onSelectLayer, onToggleLang]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 16);
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.sublabel?.toLowerCase().includes(q) ||
        it.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  const safeActiveIdx = Math.min(activeIdx, Math.max(0, filtered.length - 1));

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] hud-panel bg-[#0c121b] border-white/15 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIdx((i) => Math.max(0, i - 1));
          }
          if (e.key === 'Enter' && filtered[safeActiveIdx]) {
            e.preventDefault();
            filtered[safeActiveIdx].action();
            onClose();
          }
        }}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder={t.commandPlaceholder}
            className="flex-1 bg-transparent text-[13px] text-slate-100 placeholder:text-slate-500 outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[340px] overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-[13px] text-slate-400">
              {t.noResults}
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isAct = idx === safeActiveIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-2 text-start text-[13px] transition-colors ${
                    isAct ? 'bg-cyan-500/15 text-slate-50' : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="shrink-0">{item.icon}</span>
                    <div className="min-w-0">
                      <div className="truncate font-medium">{item.label}</div>
                      {item.sublabel && (
                        <div className="truncate text-[11px] text-slate-400">{item.sublabel}</div>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.06em] text-slate-500 shrink-0">
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
