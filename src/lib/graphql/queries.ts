import { gql } from '@apollo/client';

// ── Fragment common fields ─────────────────────────────────────────

export const KPI_FRAGMENT = gql`
  fragment KPIFields on KPI {
    label
    value
    change
    changeLabel
    sparkline
  }
`;

export const TIME_SERIES_POINT_FRAGMENT = gql`
  fragment TimeSeriesPointFields on TimeSeriesPoint {
    date
    value
    previousValue
  }
`;

export const BAR_CHART_POINT_FRAGMENT = gql`
  fragment BarChartPointFields on BarChartDataPoint {
    label
    value
    previousValue
  }
`;

export const DATA_ROW_FRAGMENT = gql`
  fragment DataRowFields on DataRow {
    date
    revenue
    users
    sessions
    conversionRate
  }
`;

// ── Queries ────────────────────────────────────────────────────────

/**
 * Fetch all dashboard data in a single query — optimal for initial page load.
 */
export const GET_DASHBOARD_DATA = gql`
  ${KPI_FRAGMENT}
  ${TIME_SERIES_POINT_FRAGMENT}
  ${BAR_CHART_POINT_FRAGMENT}

  query GetDashboardData($filters: AnalyticsFiltersInput) {
    dashboardData(filters: $filters) {
      kpis {
        ...KPIFields
      }
      revenueTimeSeries {
        ...TimeSeriesPointFields
      }
      usersTimeSeries {
        ...TimeSeriesPointFields
      }
      barChartByRegion {
        ...BarChartPointFields
      }
      barChartByCategory {
        ...BarChartPointFields
      }
      topRegions {
        label
        value
        percentage
      }
      topCategories {
        label
        value
        percentage
      }
      topChannels {
        label
        value
        percentage
      }
    }
  }
`;

/**
 * Fetch KPI data independently (for subscription fallback or selective refresh).
 */
export const GET_KPIS = gql`
  ${KPI_FRAGMENT}
  query GetKPIs($filters: AnalyticsFiltersInput) {
    kpis(filters: $filters) {
      ...KPIFields
    }
  }
`;

/**
 * Time series data for a specific metric.
 */
export const GET_TIME_SERIES = gql`
  ${TIME_SERIES_POINT_FRAGMENT}
  query GetTimeSeries($metric: String!, $filters: AnalyticsFiltersInput) {
    timeSeries(metric: $metric, filters: $filters) {
      ...TimeSeriesPointFields
    }
  }
`;

/**
 * Bar chart data grouped by dimension.
 */
export const GET_BAR_CHART_DATA = gql`
  ${BAR_CHART_POINT_FRAGMENT}
  query GetBarChartData($dimension: String!, $filters: AnalyticsFiltersInput) {
    barChartData(dimension: $dimension, filters: $filters) {
      ...BarChartPointFields
    }
  }
`;

/**
 * Paginated table data with sorting support.
 */
export const GET_TABLE_DATA = gql`
  ${DATA_ROW_FRAGMENT}
  query GetTableData(
    $filters: AnalyticsFiltersInput
    $pagination: PaginationInput
    $sort: SortInput
  ) {
    tableData(filters: $filters, pagination: $pagination, sort: $sort) {
      rows {
        ...DataRowFields
      }
      total
      totalPages
    }
  }
`;

/**
 * Available filter options.
 */
export const GET_FILTER_OPTIONS = gql`
  query GetFilterOptions {
    availableRegions
    availableCategories
    availableChannels
  }
`;

// ── Subscriptions ──────────────────────────────────────────────────

/**
 * Real-time KPI updates via WebSocket subscription.
 */
export const SUBSCRIBE_KPI_UPDATES = gql`
  ${KPI_FRAGMENT}
  subscription OnKPIUpdates($filters: AnalyticsFiltersInput) {
    kpiUpdates(filters: $filters) {
      ...KPIFields
    }
  }
`;

/**
 * Real-time time series updates.
 */
export const SUBSCRIBE_TIME_SERIES_UPDATES = gql`
  ${TIME_SERIES_POINT_FRAGMENT}
  subscription OnTimeSeriesUpdate($metric: String!, $filters: AnalyticsFiltersInput) {
    timeSeriesUpdate(metric: $metric, filters: $filters) {
      ...TimeSeriesPointFields
    }
  }
`;

// ── Types ──────────────────────────────────────────────────────────

export interface DashboardData {
  dashboardData: {
    kpis: Array<{
      label: string;
      value: number;
      change: number;
      changeLabel: string;
      sparkline: number[];
    }>;
    revenueTimeSeries: Array<{
      date: string;
      value: number;
      previousValue?: number;
    }>;
    usersTimeSeries: Array<{
      date: string;
      value: number;
      previousValue?: number;
    }>;
    barChartByRegion: Array<{
      label: string;
      value: number;
      previousValue: number;
    }>;
    barChartByCategory: Array<{
      label: string;
      value: number;
      previousValue: number;
    }>;
    topRegions: Array<{ label: string; value: number; percentage: number }>;
    topCategories: Array<{ label: string; value: number; percentage: number }>;
    topChannels: Array<{ label: string; value: number; percentage: number }>;
  };
}

export interface TableData {
  tableData: {
    rows: Array<{
      date: string;
      revenue: number;
      users: number;
      sessions: number;
      conversionRate: number;
    }>;
    total: number;
    totalPages: number;
  };
}

export interface FilterOptions {
  availableRegions: string[];
  availableCategories: string[];
  availableChannels: string[];
}

export interface AnalyticsFiltersInput {
  dateRange?: { start: string; end: string };
  regions?: string[];
  categories?: string[];
  channels?: string[];
  granularity?: 'hour' | 'day' | 'week' | 'month';
}
