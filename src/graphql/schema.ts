import { makeExecutableSchema } from '@graphql-tools/schema';
import { GraphQLResolvers } from '@apollo/server';
import {
  analyticsDataSource,
  type AnalyticsFilters,
  type KPIData,
  type TimeSeriesPoint,
} from './datasources/analytics';

// ── Type Definitions ───────────────────────────────────────────────

const typeDefs = `#graphql
  scalar Date

  input DateRangeInput {
    start: String!
    end: String!
  }

  input AnalyticsFiltersInput {
    dateRange: DateRangeInput
    regions: [String!]
    categories: [String!]
    channels: [String!]
    granularity: Granularity
  }

  input PaginationInput {
    page: Int = 1
    pageSize: Int = 25
  }

  input SortInput {
    column: String = "date"
    direction: SortDirection = "desc"
  }

  enum Granularity {
    hour
    day
    week
    month
  }

  enum SortDirection {
    asc
    desc
  }

  type KPI {
    label: String!
    value: Float!
    change: Float!
    changeLabel: String!
    sparkline: [Float!]!
  }

  type TimeSeriesPoint {
    date: String!
    value: Float!
    previousValue: Float
  }

  type BarChartDataPoint {
    label: String!
    value: Float!
    previousValue: Float!
  }

  type TopMetric {
    label: String!
    value: Float!
    percentage: Float!
  }

  type TableData {
    rows: [DataRow!]!
    total: Int!
    totalPages: Int!
  }

  type DataRow {
    date: String!
    revenue: Float!
    users: Int!
    sessions: Int!
    conversionRate: Float!
  }

  type DashboardData {
    kpis: [KPI!]!
    revenueTimeSeries: [TimeSeriesPoint!]!
    usersTimeSeries: [TimeSeriesPoint!]!
    barChartByRegion: [BarChartDataPoint!]!
    barChartByCategory: [BarChartDataPoint!]!
    topRegions: [TopMetric!]!
    topCategories: [TopMetric!]!
    topChannels: [TopMetric!]!
  }

  type Query {
    """
    Récupérer toutes les données du dashboard en un seul appel.
    Optimisé pour réduire le nombre de round-trips réseau.
    """
    dashboardData(filters: AnalyticsFiltersInput): DashboardData!

    """
    Récupérer les KPIs principaux du dashboard.
    """
    kpis(filters: AnalyticsFiltersInput): [KPI!]!

    """
    Série temporelle pour une métrique spécifique.
    """
    timeSeries(
      metric: String!
      filters: AnalyticsFiltersInput
    ): [TimeSeriesPoint!]!

    """
    Données groupées par dimension pour le graphique en barres.
    """
    barChartData(
      dimension: String!
      filters: AnalyticsFiltersInput
    ): [BarChartDataPoint!]!

    """
    Données tabulaires avec pagination et tri.
    """
    tableData(
      filters: AnalyticsFiltersInput
      pagination: PaginationInput
      sort: SortInput
    ): TableData!

    """
    Top métriques par dimension.
    """
    topMetrics(
      dimension: String!
      filters: AnalyticsFiltersInput
    ): [TopMetric!]!

    """
    Liste des régions disponibles pour les filtres.
    """
    availableRegions: [String!]!

    """
    Liste des catégories disponibles pour les filtres.
    """
    availableCategories: [String!]!

    """
    Liste des canaux disponibles pour les filtres.
    """
    availableChannels: [String!]!
  }

  type Subscription {
    """
    Mise à jour en temps réel des KPIs via WebSocket.
    Émet un événement toutes les 5 secondes.
    """
    kpiUpdates(filters: AnalyticsFiltersInput): KPI!

    """
    Mise à jour temps réel d'une série temporelle.
    """
    timeSeriesUpdate(
      metric: String!
      filters: AnalyticsFiltersInput
    ): TimeSeriesPoint!
  }
`;

// ── Resolvers ──────────────────────────────────────────────────────

const parseFilters = (input?: Record<string, unknown>): AnalyticsFilters => {
  if (!input) return {};
  return {
    dateRange: input.dateRange as AnalyticsFilters['dateRange'],
    regions: input.regions as string[],
    categories: input.categories as string[],
    channels: input.channels as string[],
    granularity: input.granularity as AnalyticsFilters['granularity'],
  };
};

const resolvers: GraphQLResolvers = {
  Query: {
    dashboardData: async (_root, { filters }) => {
      const parsedFilters = parseFilters(filters as Record<string, unknown>);

      const [kpis, revenueTimeSeries, usersTimeSeries, barChartByRegion, barChartByCategory, topRegions, topCategories, topChannels] =
        await Promise.all([
          analyticsDataSource.getKPIs(parsedFilters),
          analyticsDataSource.getTimeSeries('revenue', parsedFilters),
          analyticsDataSource.getTimeSeries('users', parsedFilters),
          analyticsDataSource.getBarChartData('region', parsedFilters),
          analyticsDataSource.getBarChartData('category', parsedFilters),
          analyticsDataSource.getTopMetrics('regions', parsedFilters),
          analyticsDataSource.getTopMetrics('categories', parsedFilters),
          analyticsDataSource.getTopMetrics('channels', parsedFilters),
        ]);

      return {
        kpis,
        revenueTimeSeries,
        usersTimeSeries,
        barChartByRegion,
        barChartByCategory,
        topRegions,
        topCategories,
        topChannels,
      };
    },

    kpis: async (_root, { filters }) => {
      const parsedFilters = parseFilters(filters as Record<string, unknown>);
      return analyticsDataSource.getKPIs(parsedFilters);
    },

    timeSeries: async (_root, { metric, filters }) => {
      const parsedFilters = parseFilters(filters as Record<string, unknown>);
      return analyticsDataSource.getTimeSeries(metric as string, parsedFilters);
    },

    barChartData: async (_root, { dimension, filters }) => {
      const parsedFilters = parseFilters(filters as Record<string, unknown>);
      return analyticsDataSource.getBarChartData(dimension as string, parsedFilters);
    },

    tableData: async (_root, { filters, pagination, sort }) => {
      const parsedFilters = parseFilters(filters as Record<string, unknown>);
      const pag = {
        page: (pagination?.page as number) || 1,
        pageSize: (pagination?.pageSize as number) || 25,
      };
      const sortConfig = {
        column: (sort?.column as string) || 'date',
        direction: ((sort?.direction as string) || 'desc') as 'asc' | 'desc',
      };
      return analyticsDataSource.getTableData(parsedFilters, pag, sortConfig);
    },

    topMetrics: async (_root, { dimension, filters }) => {
      const parsedFilters = parseFilters(filters as Record<string, unknown>);
      return analyticsDataSource.getTopMetrics(
        dimension as 'regions' | 'categories' | 'channels',
        parsedFilters
      );
    },

    availableRegions: async () => {
      // In production, fetch from database
      return ['Europe', 'Amérique du Nord', 'Asie', 'Afrique', 'Amérique du Sud', 'Océanie'];
    },

    availableCategories: async () => {
      return ['Électronique', 'Mode', 'Alimentation', 'Services', 'Logiciel', 'Santé'];
    },

    availableChannels: async () => {
      return ['Organique', 'Payant', 'Social', 'Email', 'Direct', 'Referral'];
    },
  },

  Subscription: {
    kpiUpdates: {
      subscribe: async function* (_root, { filters }) {
        const parsedFilters = parseFilters(filters as Record<string, unknown>);
        const interval = parseInt(process.env.SAMPLE_INTERVAL_MS || '5000', 10);

        while (true) {
          const kpis: KPIData[] = await analyticsDataSource.getKPIs(parsedFilters);
          for (const kpi of kpis) {
            yield { kpiUpdates: kpi };
          }
          await new Promise((resolve) => setTimeout(resolve, interval));
        }
      },
    },

    timeSeriesUpdate: {
      subscribe: async function* (_root, { metric, filters }) {
        const parsedFilters = parseFilters(filters as Record<string, unknown>);
        const interval = parseInt(process.env.SAMPLE_INTERVAL_MS || '5000', 10);

        while (true) {
          const points: TimeSeriesPoint[] = await analyticsDataSource.getTimeSeries(
            metric as string,
            parsedFilters
          );
          if (points.length > 0) {
            yield { timeSeriesUpdate: points[points.length - 1] };
          }
          await new Promise((resolve) => setTimeout(resolve, interval));
        }
      },
    },
  },
};

// ── Schema Export ──────────────────────────────────────────────────

export const schema = makeExecutableSchema({
  typeDefs,
  resolvers,
});
