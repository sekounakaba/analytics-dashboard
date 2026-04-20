import { Pool } from 'pg';

export interface AnalyticsFilters {
  dateRange?: { start: string; end: string };
  regions?: string[];
  categories?: string[];
  channels?: string[];
  granularity?: 'hour' | 'day' | 'week' | 'month';
}

export interface TimeSeriesPoint {
  date: string;
  value: number;
  previousValue?: number;
}

export interface KPIData {
  label: string;
  value: number;
  change: number;
  changeLabel: string;
  sparkline: number[];
}

export interface ChartDataRow {
  date: string;
  revenue: number;
  users: number;
  sessions: number;
  conversionRate: number;
  region?: string;
  category?: string;
  channel?: string;
}

export interface TopMetric {
  label: string;
  value: number;
  percentage: number;
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: parseInt(process.env.DATABASE_POOL_SIZE || '20', 10),
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

export class AnalyticsDataSource {
  /**
   * Retrieve aggregated KPIs for the dashboard summary.
   */
  async getKPIs(filters: AnalyticsFilters): Promise<KPIData[]> {
    const client = await pool.connect();
    try {
      const dateCondition = this.buildDateCondition(filters);

      const kpiQueries = [
        {
          label: 'Revenu Total',
          query: `
            SELECT
              COALESCE(SUM(amount), 0) as value,
              COALESCE(SUM(amount) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days'), 0) as prev_value
            FROM transactions
            WHERE ${dateCondition}
          `,
        },
        {
          label: 'Utilisateurs Actifs',
          query: `
            SELECT
              COUNT(DISTINCT user_id) as value,
              COUNT(DISTINCT user_id) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days') as prev_value
            FROM user_sessions
            WHERE ${dateCondition}
          `,
        },
        {
          label: 'Taux de Conversion',
          query: `
            SELECT
              ROUND(
                (COUNT(*) FILTER (WHERE event_type = 'purchase')::numeric /
                 NULLIF(COUNT(*) FILTER (WHERE event_type = 'page_view'), 0)) * 100, 2
              ) as value,
              ROUND(
                (COUNT(*) FILTER (WHERE event_type = 'purchase' AND created_at >= NOW() - INTERVAL '30 days')::numeric /
                 NULLIF(COUNT(*) FILTER (WHERE event_type = 'page_view' AND created_at >= NOW() - INTERVAL '30 days'), 0)) * 100, 2
              ) as prev_value
            FROM events
            WHERE ${dateCondition}
          `,
        },
        {
          label: 'Sessions',
          query: `
            SELECT
              COUNT(*) as value,
              COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days') as prev_value
            FROM user_sessions
            WHERE ${dateCondition}
          `,
        },
      ];

      const results: KPIData[] = [];

      for (const kpi of kpiQueries) {
        const { rows } = await client.query(kpi.query);
        const current = parseFloat(rows[0]?.value || '0');
        const previous = parseFloat(rows[0]?.prev_value || '0');
        const change = previous !== 0 ? parseFloat((((current - previous) / previous) * 100).toFixed(2)) : 0;

        results.push({
          label: kpi.label,
          value: current,
          change,
          changeLabel: change >= 0 ? 'vs période précédente' : 'vs période précédente',
          sparkline: await this.getSparklineData(kpi.label, filters),
        });
      }

      return results;
    } finally {
      client.release();
    }
  }

  /**
   * Get time series data for the line chart.
   */
  async getTimeSeries(
    metric: string,
    filters: AnalyticsFilters
  ): Promise<TimeSeriesPoint[]> {
    const client = await pool.connect();
    try {
      const granularity = filters.granularity || 'day';
      const dateCondition = this.buildDateCondition(filters);
      const truncFn = this.getTruncFunction(granularity);

      const metricColumn = this.getMetricColumn(metric);

      const query = `
        SELECT
          ${truncFn}(created_at) as date,
          ${metricColumn} as value,
          LAG(${metricColumn}) OVER (ORDER BY ${truncFn}(created_at)) as previous_value
        FROM aggregated_metrics
        WHERE ${dateCondition}
        GROUP BY ${truncFn}(created_at)
        ORDER BY date ASC
        LIMIT 500
      `;

      const { rows } = await client.query(query);

      return rows.map((row) => ({
        date: row.date,
        value: parseFloat(row.value),
        previousValue: row.previous_value ? parseFloat(row.previous_value) : undefined,
      }));
    } finally {
      client.release();
    }
  }

  /**
   * Get bar chart data grouped by a dimension.
   */
  async getBarChartData(
    dimension: string,
    filters: AnalyticsFilters
  ): Promise<{ label: string; value: number; previousValue: number }[]> {
    const client = await pool.connect();
    try {
      const dateCondition = this.buildDateCondition(filters);
      const prevDateCondition = this.buildPreviousPeriodCondition(filters);

      const dimensionColumn = this.getDimensionColumn(dimension);

      const query = `
        SELECT
          ${dimensionColumn} as label,
          COALESCE(SUM(current.amount), 0) as value,
          COALESCE(SUM(previous.amount), 0) as previous_value
        FROM (
          SELECT ${dimensionColumn}, SUM(amount) as amount
          FROM transactions
          WHERE ${dateCondition}
          GROUP BY ${dimensionColumn}
        ) current
        FULL OUTER JOIN (
          SELECT ${dimensionColumn}, SUM(amount) as amount
          FROM transactions
          WHERE ${prevDateCondition}
          GROUP BY ${dimensionColumn}
        ) previous ON current.${dimensionColumn} = previous.${dimensionColumn}
        GROUP BY ${dimensionColumn}
        ORDER BY value DESC
        LIMIT 20
      `;

      const { rows } = await client.query(query);
      return rows.map((row) => ({
        label: row.label || 'N/A',
        value: parseFloat(row.value),
        previousValue: parseFloat(row.previous_value || '0'),
      }));
    } finally {
      client.release();
    }
  }

  /**
   * Get paginated table data with sorting and filtering.
   */
  async getTableData(
    filters: AnalyticsFilters,
    pagination: { page: number; pageSize: number },
    sort: { column: string; direction: 'asc' | 'desc' }
  ): Promise<{ rows: ChartDataRow[]; total: number; totalPages: number }> {
    const client = await pool.connect();
    try {
      const dateCondition = this.buildDateCondition(filters);
      const offset = (pagination.page - 1) * pagination.pageSize;
      const validColumns = ['date', 'revenue', 'users', 'sessions', 'conversionRate'];
      const sortColumn = validColumns.includes(sort.column) ? sort.column : 'date';
      const sortDir = sort.direction === 'asc' ? 'ASC' : 'DESC';

      const countQuery = `
        SELECT COUNT(*) as total
        FROM daily_aggregates
        WHERE ${dateCondition}
      `;

      const dataQuery = `
        SELECT
          date_trunc('day', date) as date,
          revenue,
          active_users as users,
          sessions,
          conversion_rate as "conversionRate"
        FROM daily_aggregates
        WHERE ${dateCondition}
        ORDER BY ${sortColumn} ${sortDir}
        LIMIT $1 OFFSET $2
      `;

      const [{ rows: countRows }, { rows: dataRows }] = await Promise.all([
        client.query(countQuery),
        client.query(dataQuery, [pagination.pageSize, offset]),
      ]);

      const total = parseInt(countRows[0]?.total || '0', 10);

      return {
        rows: dataRows.map((row) => ({
          date: row.date,
          revenue: parseFloat(row.revenue),
          users: parseInt(row.users, 10),
          sessions: parseInt(row.sessions, 10),
          conversionRate: parseFloat(row.conversionRate),
        })),
        total,
        totalPages: Math.ceil(total / pagination.pageSize),
      };
    } finally {
      client.release();
    }
  }

  /**
   * Get top metrics for a specific dimension.
   */
  async getTopMetrics(
    dimension: 'regions' | 'categories' | 'channels',
    filters: AnalyticsFilters
  ): Promise<TopMetric[]> {
    const client = await pool.connect();
    try {
      const dateCondition = this.buildDateCondition(filters);
      const dimensionColumn = this.getDimensionColumn(dimension.slice(0, -1));

      const query = `
        SELECT
          ${dimensionColumn} as label,
          SUM(amount) as value
        FROM transactions
        WHERE ${dateCondition}
        GROUP BY ${dimensionColumn}
        ORDER BY value DESC
        LIMIT 5
      `;

      const { rows } = await client.query(query);
      const total = rows.reduce((sum, row) => sum + parseFloat(row.value), 0);

      return rows.map((row) => ({
        label: row.label || 'N/A',
        value: parseFloat(row.value),
        percentage: total > 0 ? parseFloat(((parseFloat(row.value) / total) * 100).toFixed(1)) : 0,
      }));
    } finally {
      client.release();
    }
  }

  // ── Private helpers ──────────────────────────────────────────────

  private buildDateCondition(filters: AnalyticsFilters): string {
    if (filters.dateRange?.start && filters.dateRange?.end) {
      return `created_at BETWEEN '${filters.dateRange.start}' AND '${filters.dateRange.end}'`;
    }
    return "created_at >= NOW() - INTERVAL '7 days'";
  }

  private buildPreviousPeriodCondition(filters: AnalyticsFilters): string {
    if (filters.dateRange?.start && filters.dateRange?.end) {
      const start = new Date(filters.dateRange.start);
      const end = new Date(filters.dateRange.end);
      const diff = end.getTime() - start.getTime();
      const prevStart = new Date(start.getTime() - diff).toISOString();
      const prevEnd = start.toISOString();
      return `created_at BETWEEN '${prevStart}' AND '${prevEnd}'`;
    }
    return "created_at >= NOW() - INTERVAL '14 days' AND created_at < NOW() - INTERVAL '7 days'";
  }

  private getTruncFunction(granularity: string): string {
    const map: Record<string, string> = {
      hour: "date_trunc('hour'",
      day: "date_trunc('day'",
      week: "date_trunc('week'",
      month: "date_trunc('month'",
    };
    return map[granularity] || "date_trunc('day'";
  }

  private getMetricColumn(metric: string): string {
    const map: Record<string, string> = {
      revenue: 'SUM(amount)',
      users: 'COUNT(DISTINCT user_id)',
      sessions: 'COUNT(*)',
      conversionRate: 'ROUND((COUNT(*) FILTER (WHERE event_type = \'purchase\')::numeric / NULLIF(COUNT(*) FILTER (WHERE event_type = \'page_view\'), 0)) * 100, 2)',
    };
    return map[metric] || 'SUM(amount)';
  }

  private getDimensionColumn(dimension: string): string {
    const map: Record<string, string> = {
      region: 'region',
      category: 'category',
      channel: 'channel',
    };
    return map[dimension] || 'region';
  }

  private async getSparklineData(
    kpiLabel: string,
    _filters: AnalyticsFilters
  ): Promise<number[]> {
    // In production, this would query the last 12 data points for the KPI
    const client = await pool.connect();
    try {
      const metricColumn = this.getMetricColumn(
        kpiLabel === 'Revenu Total'
          ? 'revenue'
          : kpiLabel === 'Utilisateurs Actifs'
            ? 'users'
            : kpiLabel === 'Taux de Conversion'
              ? 'conversionRate'
              : 'sessions'
      );

      const query = `
        SELECT ${metricColumn} as value
        FROM daily_aggregates
        WHERE date >= NOW() - INTERVAL '14 days'
        GROUP BY date_trunc('day', date)
        ORDER BY date_trunc('day', date)
        LIMIT 14
      `;

      const { rows } = await client.query(query);
      return rows.map((row) => parseFloat(row.value));
    } finally {
      client.release();
    }
  }
}

export const analyticsDataSource = new AnalyticsDataSource();
