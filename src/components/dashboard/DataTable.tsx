'use client';

import { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@apollo/client';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  GET_TABLE_DATA,
  type AnalyticsFiltersInput,
} from '@/lib/graphql/queries';

interface DataTableProps {
  filters: AnalyticsFiltersInput;
}

interface SortConfig {
  column: string;
  direction: 'asc' | 'desc';
}

export default function DataTable({ filters }: DataTableProps) {
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [sort, setSort] = useState<SortConfig>({ column: 'date', direction: 'desc' });
  const [columnFilter, setColumnFilter] = useState<string>('');

  const { data, loading, error } = useQuery(GET_TABLE_DATA, {
    variables: {
      filters,
      pagination: { page, pageSize },
      sort,
    },
    fetchPolicy: 'cache-and-network',
  });

  const tableData = data?.tableData;

  // Filter rows locally for quick search
  const filteredRows = useMemo(() => {
    if (!tableData?.rows) return [];
    if (!columnFilter) return tableData.rows;

    const lowerFilter = columnFilter.toLowerCase();
    return tableData.rows.filter((row) =>
      Object.values(row).some((val) =>
        String(val).toLowerCase().includes(lowerFilter)
      )
    );
  }, [tableData?.rows, columnFilter]);

  const handleSort = useCallback(
    (column: string) => {
      setSort((prev) => ({
        column,
        direction: prev.column === column && prev.direction === 'asc' ? 'desc' : 'asc',
      }));
      setPage(1);
    },
    []
  );

  const handleExportCSV = useCallback(() => {
    if (!tableData?.rows) return;

    const headers = ['Date', 'Revenu', 'Utilisateurs', 'Sessions', 'Taux Conversion'];
    const csvRows = [
      headers.join(','),
      ...tableData.rows.map((row) =>
        [
          row.date,
          row.revenue.toFixed(2),
          row.users,
          row.sessions,
          `${row.conversionRate}%`,
        ].join(',')
      ),
    ];

    const csvContent = csvRows.join('\n');
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `analytics-export-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }, [tableData?.rows]);

  const columns = [
    { key: 'date', label: 'Date', sortable: true },
    { key: 'revenue', label: 'Revenu', sortable: true },
    { key: 'users', label: 'Utilisateurs', sortable: true },
    { key: 'sessions', label: 'Sessions', sortable: true },
    { key: 'conversionRate', label: 'Conv. Rate', sortable: true },
  ];

  const formatCellValue = (key: string, value: number | string): string => {
    switch (key) {
      case 'date':
        return format(new Date(value as string), 'dd MMM yyyy', { locale: fr });
      case 'revenue':
        return `€${(value as number).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}`;
      case 'users':
      case 'sessions':
        return (value as number).toLocaleString('fr-FR');
      case 'conversionRate':
        return `${(value as number).toFixed(2)}%`;
      default:
        return String(value);
    }
  };

  const SortIcon = ({ column }: { column: string }) => {
    if (sort.column !== column) {
      return (
        <svg className="ml-1 h-3 w-3 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      );
    }
    return sort.direction === 'asc' ? (
      <svg className="ml-1 h-3 w-3 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="ml-1 h-3 w-3 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    );
  };

  return (
    <div>
      {/* Table Toolbar */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <svg
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Rechercher..."
              value={columnFilter}
              onChange={(e) => setColumnFilter(e.target.value)}
              className="input-field pl-9"
            />
          </div>

          {/* Results count */}
          {tableData && (
            <span className="text-xs text-slate-400">
              {filteredRows.length} résultat{filteredRows.length !== 1 ? 's' : ''}
              {tableData.total !== filteredRows.length && ` sur ${tableData.total}`}
            </span>
          )}
        </div>

        {/* Export */}
        <button
          onClick={handleExportCSV}
          disabled={loading || !tableData?.rows.length}
          className="btn-secondary gap-2"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          Exporter CSV
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Erreur de chargement : {error.message}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 ${
                    col.sortable ? 'cursor-pointer select-none hover:text-slate-700' : ''
                  }`}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  <span className="flex items-center">
                    {col.label}
                    {col.sortable && <SortIcon column={col.key} />}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && !filteredRows.length ? (
              // Loading skeleton
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3">
                      <div className="h-4 w-24 rounded bg-slate-200" />
                    </td>
                  ))}
                </tr>
              ))
            ) : filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-8 text-center text-sm text-slate-400"
                >
                  Aucune donnée disponible
                </td>
              </tr>
            ) : (
              filteredRows.map((row, index) => (
                <tr
                  key={row.date + index}
                  className="transition-colors hover:bg-slate-50"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 ${
                        col.key === 'revenue' ? 'font-medium text-slate-900' : 'text-slate-600'
                      }`}
                    >
                      {formatCellValue(col.key, row[col.key as keyof typeof row])}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {tableData && tableData.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Page {page} sur {tableData.totalPages} — {tableData.total} lignes au total
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(1)}
              disabled={page === 1}
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
            >
              Début
            </button>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
            >
              Précédent
            </button>

            {/* Page numbers */}
            {Array.from({ length: Math.min(5, tableData.totalPages) }).map((_, i) => {
              const pageNum =
                page <= 3
                  ? i + 1
                  : page >= tableData.totalPages - 2
                    ? tableData.totalPages - 4 + i
                    : page - 2 + i;
              if (pageNum < 1 || pageNum > tableData.totalPages) return null;
              return (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    page === pageNum
                      ? 'bg-brand-600 text-white'
                      : 'border border-slate-300 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              onClick={() => setPage((p) => Math.min(tableData.totalPages, p + 1))}
              disabled={page === tableData.totalPages}
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
            >
              Suivant
            </button>
            <button
              onClick={() => setPage(tableData.totalPages)}
              disabled={page === tableData.totalPages}
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
            >
              Fin
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
