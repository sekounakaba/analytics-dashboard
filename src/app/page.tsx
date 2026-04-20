'use client';

import { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@apollo/client';
import { format, subDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import KPICard from '@/components/dashboard/KPICard';
import LineChart from '@/components/dashboard/LineChart';
import BarChart from '@/components/dashboard/BarChart';
import FilterPanel from '@/components/dashboard/FilterPanel';
import DataTable from '@/components/dashboard/DataTable';
import { GET_DASHBOARD_DATA } from '@/lib/graphql/queries';
import type { AnalyticsFiltersInput } from '@/lib/graphql/queries';

export default function DashboardPage() {
  const [filters, setFilters] = useState<AnalyticsFiltersInput>({
    dateRange: {
      start: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
      end: format(new Date(), 'yyyy-MM-dd'),
    },
    granularity: 'day',
  });

  const { data, loading, error } = useQuery(GET_DASHBOARD_DATA, {
    variables: { filters },
    pollInterval: 30000,
    errorPolicy: 'all',
  });

  const handleFiltersChange = useCallback((newFilters: AnalyticsFiltersInput) => {
    setFilters(newFilters);
  }, []);

  const dashboardData = data?.dashboardData;

  const kpiCards = useMemo(() => {
    if (!dashboardData?.kpis) return null;

    const iconMap: Record<string, string> = {
      'Revenu Total': '💰',
      'Utilisateurs Actifs': '👥',
      'Taux de Conversion': '📈',
      'Sessions': '🖥️',
    };

    const colorMap: Record<string, string> = {
      'Revenu Total': 'blue',
      'Utilisateurs Actifs': 'green',
      'Taux de Conversion': 'purple',
      'Sessions': 'amber',
    };

    return dashboardData.kpis.map((kpi, index) => (
      <div key={kpi.label} className={`animate-in stagger-${index + 1} opacity-0`}>
        <KPICard
          label={kpi.label}
          value={kpi.value}
          change={kpi.change}
          changeLabel={kpi.changeLabel}
          sparkline={kpi.sparkline}
          icon={iconMap[kpi.label] || '📊'}
          color={colorMap[kpi.label] || 'blue'}
          prefix={kpi.label === 'Revenu Total' ? '€' : ''}
          suffix={kpi.label === 'Taux de Conversion' ? '%' : ''}
        />
      </div>
    ));
  }, [dashboardData?.kpis]);

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6">
      {/* Page Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Vue d&apos;ensemble
          </h2>
          <p className="text-sm text-slate-500">
            Analyse de performance du{' '}
            {format(subDays(new Date(), 30), 'dd MMM yyyy', { locale: fr })} au{' '}
            {format(new Date(), 'dd MMM yyyy', { locale: fr })}
          </p>
        </div>
      </div>

      {/* Filter Panel */}
      <div className="mb-6 animate-in stagger-1 opacity-0">
        <FilterPanel
          filters={filters}
          onChange={handleFiltersChange}
          loading={loading}
        />
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100">
              <svg className="h-4 w-4 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-red-800">Erreur de chargement</p>
              <p className="text-xs text-red-600">{error.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !dashboardData && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card animate-pulse p-6">
              <div className="mb-4 h-4 w-24 rounded bg-slate-200" />
              <div className="mb-2 h-8 w-32 rounded bg-slate-200" />
              <div className="h-3 w-20 rounded bg-slate-100" />
              <div className="mt-4 h-12 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {/* KPI Cards */}
      {kpiCards && (
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {kpiCards}
        </div>
      )}

      {/* Charts Row */}
      {dashboardData && (
        <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
          {/* Revenue Line Chart */}
          <div className="card animate-in stagger-2 opacity-0 p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Évolution du Revenu
                </h3>
                <p className="text-xs text-slate-500">
                  Comparaison période actuelle vs précédente
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
                  Actuel
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  Précédent
                </span>
              </div>
            </div>
            <LineChart
              data={dashboardData.revenueTimeSeries.map((p) => ({
                date: p.date,
                value: p.value,
                previousValue: p.previousValue,
              }))}
              height={280}
              color="#3b82f6"
              formatValue={(v) => `€${(v / 1000).toFixed(1)}K`}
            />
          </div>

          {/* Users Line Chart */}
          <div className="card animate-in stagger-3 opacity-0 p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Utilisateurs Actifs
                </h3>
                <p className="text-xs text-slate-500">
                  Tendance quotidienne des utilisateurs uniques
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Actuel
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  Précédent
                </span>
              </div>
            </div>
            <LineChart
              data={dashboardData.usersTimeSeries.map((p) => ({
                date: p.date,
                value: p.value,
                previousValue: p.previousValue,
              }))}
              height={280}
              color="#10b981"
              formatValue={(v) => v.toLocaleString('fr-FR')}
              areaOpacity={0.1}
            />
          </div>

          {/* Bar Chart - Revenue by Region */}
          <div className="card animate-in stagger-4 opacity-0 p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Revenu par Région
                </h3>
                <p className="text-xs text-slate-500">
                  Comparaison avec la période précédente
                </p>
              </div>
            </div>
            <BarChart
              data={dashboardData.barChartByRegion.map((d) => ({
                label: d.label,
                value: d.value,
                previousValue: d.previousValue,
              }))}
              height={280}
              color="#3b82f6"
              formatValue={(v) => `€${(v / 1000).toFixed(1)}K`}
            />
          </div>

          {/* Bar Chart - Revenue by Category */}
          <div className="card animate-in stagger-4 opacity-0 p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Revenu par Catégorie
                </h3>
                <p className="text-xs text-slate-500">
                  Performance par segment produit
                </p>
              </div>
            </div>
            <BarChart
              data={dashboardData.barChartByCategory.map((d) => ({
                label: d.label,
                value: d.value,
                previousValue: d.previousValue,
              }))}
              height={280}
              color="#8b5cf6"
              formatValue={(v) => `€${(v / 1000).toFixed(1)}K`}
            />
          </div>
        </div>
      )}

      {/* Top Metrics Row */}
      {dashboardData && (
        <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Top Regions */}
          <div className="card p-6">
            <h3 className="mb-4 text-sm font-semibold text-slate-900">Top Régions</h3>
            <div className="space-y-3">
              {dashboardData.topRegions.map((region, i) => (
                <div key={region.label} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600">
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-700">{region.label}</span>
                      <span className="font-medium text-slate-900">
                        {region.percentage}%
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100">
                      <div
                        className="h-1.5 rounded-full bg-brand-500 transition-all duration-500"
                        style={{ width: `${region.percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Categories */}
          <div className="card p-6">
            <h3 className="mb-4 text-sm font-semibold text-slate-900">Top Catégories</h3>
            <div className="space-y-3">
              {dashboardData.topCategories.map((cat, i) => (
                <div key={cat.label} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600">
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-700">{cat.label}</span>
                      <span className="font-medium text-slate-900">
                        {cat.percentage}%
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100">
                      <div
                        className="h-1.5 rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${cat.percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Channels */}
          <div className="card p-6">
            <h3 className="mb-4 text-sm font-semibold text-slate-900">Top Canaux</h3>
            <div className="space-y-3">
              {dashboardData.topChannels.map((ch, i) => (
                <div key={ch.label} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600">
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-700">{ch.label}</span>
                      <span className="font-medium text-slate-900">
                        {ch.percentage}%
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100">
                      <div
                        className="h-1.5 rounded-full bg-purple-500 transition-all duration-500"
                        style={{ width: `${ch.percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Data Table */}
      {dashboardData && (
        <div className="card animate-in stagger-4 opacity-0 p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Données Détaillées
              </h3>
              <p className="text-xs text-slate-500">
                Exportable en CSV et PDF • Tri et pagination dynamiques
              </p>
            </div>
          </div>
          <DataTable filters={filters} />
        </div>
      )}
    </div>
  );
}
