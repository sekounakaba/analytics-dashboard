'use client';

import { useState, useCallback, useMemo } from 'react';
import { format, subDays, subWeeks, subMonths } from 'date-fns';
import { fr } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import type { AnalyticsFiltersInput } from '@/lib/graphql/queries';

interface FilterPanelProps {
  filters: AnalyticsFiltersInput;
  onChange: (filters: AnalyticsFiltersInput) => void;
  loading?: boolean;
}

const GRANULARITY_OPTIONS = [
  { value: 'hour', label: 'Heure' },
  { value: 'day', label: 'Jour' },
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
] as const;

const PRESET_RANGES = [
  {
    label: '7 jours',
    getValue: () => ({
      start: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
      end: format(new Date(), 'yyyy-MM-dd'),
    }),
  },
  {
    label: '30 jours',
    getValue: () => ({
      start: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
      end: format(new Date(), 'yyyy-MM-dd'),
    }),
  },
  {
    label: '90 jours',
    getValue: () => ({
      start: format(subDays(new Date(), 90), 'yyyy-MM-dd'),
      end: format(new Date(), 'yyyy-MM-dd'),
    }),
  },
  {
    label: 'Cette semaine',
    getValue: () => ({
      start: format(subWeeks(new Date(), 1), 'yyyy-MM-dd'),
      end: format(new Date(), 'yyyy-MM-dd'),
    }),
  },
  {
    label: 'Ce mois',
    getValue: () => ({
      start: format(subMonths(new Date(), 1), 'yyyy-MM-dd'),
      end: format(new Date(), 'yyyy-MM-dd'),
    }),
  },
  {
    label: '3 mois',
    getValue: () => ({
      start: format(subMonths(new Date(), 3), 'yyyy-MM-dd'),
      end: format(new Date(), 'yyyy-MM-dd'),
    }),
  },
] as const;

const DEFAULT_REGIONS = ['Europe', 'Amérique du Nord', 'Asie', 'Afrique', 'Amérique du Sud', 'Océanie'];
const DEFAULT_CATEGORIES = ['Électronique', 'Mode', 'Alimentation', 'Services', 'Logiciel', 'Santé'];
const DEFAULT_CHANNELS = ['Organique', 'Payant', 'Social', 'Email', 'Direct', 'Referral'];

export default function FilterPanel({ filters, onChange, loading }: FilterPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.regions?.length) count++;
    if (filters.categories?.length) count++;
    if (filters.channels?.length) count++;
    if (filters.granularity && filters.granularity !== 'day') count++;
    return count;
  }, [filters]);

  const handlePresetRange = useCallback(
    (preset: (typeof PRESET_RANGES)[number]) => {
      onChange({
        ...filters,
        dateRange: preset.getValue(),
      });
    },
    [filters, onChange]
  );

  const handleGranularityChange = useCallback(
    (granularity: 'hour' | 'day' | 'week' | 'month') => {
      onChange({ ...filters, granularity });
    },
    [filters, onChange]
  );

  const toggleArrayFilter = useCallback(
    (key: 'regions' | 'categories' | 'channels', value: string) => {
      const current = filters[key] || [];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      onChange({ ...filters, [key]: next.length > 0 ? next : undefined });
    },
    [filters, onChange]
  );

  const clearFilters = useCallback(() => {
    onChange({
      dateRange: {
        start: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
        end: format(new Date(), 'yyyy-MM-dd'),
      },
      granularity: 'day',
    });
  }, [onChange]);

  return (
    <div className="card overflow-hidden">
      {/* Header - Always visible */}
      <div className="flex items-center justify-between px-5 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900"
          >
            <svg
              className={`h-4 w-4 text-slate-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
            Filtres
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Date Presets */}
          <div className="hidden items-center gap-1 md:flex">
            {PRESET_RANGES.slice(0, 3).map((preset) => (
              <button
                key={preset.label}
                onClick={() => handlePresetRange(preset)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  filters.dateRange?.start === preset.getValue().start
                    ? 'bg-brand-100 text-brand-700'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Granularity */}
          <select
            value={filters.granularity || 'day'}
            onChange={(e) =>
              handleGranularityChange(
                e.target.value as 'hour' | 'day' | 'week' | 'month'
              )
            }
            className="select-field"
          >
            {GRANULARITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              className="text-xs font-medium text-slate-400 hover:text-red-500"
            >
              Réinitialiser
            </button>
          )}
        </div>
      </div>

      {/* Expanded Filters */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-slate-100 px-5 py-4">
              {/* Date Range */}
              <div className="mb-4">
                <label className="mb-2 block text-xs font-medium text-slate-500">
                  Période
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_RANGES.map((preset) => (
                    <button
                      key={preset.label}
                      onClick={() => handlePresetRange(preset)}
                      disabled={loading}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                        filters.dateRange?.start === preset.getValue().start
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="date"
                    value={filters.dateRange?.start || ''}
                    onChange={(e) =>
                      onChange({
                        ...filters,
                        dateRange: {
                          start: e.target.value,
                          end: filters.dateRange?.end || format(new Date(), 'yyyy-MM-dd'),
                        },
                      })
                    }
                    className="input-field flex-1"
                    disabled={loading}
                  />
                  <span className="text-xs text-slate-400">→</span>
                  <input
                    type="date"
                    value={filters.dateRange?.end || ''}
                    onChange={(e) =>
                      onChange({
                        ...filters,
                        dateRange: {
                          start: filters.dateRange?.start || format(subDays(new Date(), 30), 'yyyy-MM-dd'),
                          end: e.target.value,
                        },
                      })
                    }
                    className="input-field flex-1"
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Multi-select filter sections */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {/* Regions */}
                <FilterGroup
                  title="Régions"
                  options={DEFAULT_REGIONS}
                  selected={filters.regions || []}
                  onToggle={(v) => toggleArrayFilter('regions', v)}
                  disabled={loading}
                />

                {/* Categories */}
                <FilterGroup
                  title="Catégories"
                  options={DEFAULT_CATEGORIES}
                  selected={filters.categories || []}
                  onToggle={(v) => toggleArrayFilter('categories', v)}
                  disabled={loading}
                />

                {/* Channels */}
                <FilterGroup
                  title="Canaux"
                  options={DEFAULT_CHANNELS}
                  selected={filters.channels || []}
                  onToggle={(v) => toggleArrayFilter('channels', v)}
                  disabled={loading}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Sub-component: Filter Group with pill toggle buttons ───────────

interface FilterGroupProps {
  title: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  disabled?: boolean;
}

function FilterGroup({ title, options, selected, onToggle, disabled }: FilterGroupProps) {
  return (
    <div>
      <label className="mb-2 block text-xs font-medium text-slate-500">
        {title}
        {selected.length > 0 && (
          <span className="ml-1 text-brand-600">({selected.length})</span>
        )}
      </label>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option}
            onClick={() => onToggle(option)}
            disabled={disabled}
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-all ${
              selected.includes(option)
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
