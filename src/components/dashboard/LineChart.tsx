'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface TimeSeriesDatum {
  date: string;
  value: number;
  previousValue?: number;
}

interface LineChartProps {
  data: TimeSeriesDatum[];
  height?: number;
  color?: string;
  areaOpacity?: number;
  formatValue?: (value: number) => string;
}

interface TooltipData {
  x: number;
  y: number;
  datum: TimeSeriesDatum;
}

export default function LineChart({
  data,
  height = 280,
  color = '#3b82f6',
  areaOpacity = 0.05,
  formatValue = (v) => v.toLocaleString('fr-FR'),
}: LineChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height });

  // Responsive resize observer
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width } = entry.contentRect;
        setDimensions({ width, height });
      }
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [height]);

  const handleMouseMove = useCallback(
    (event: MouseEvent, scaleX: d3.ScaleTime<number, number>, scaleY: d3.ScaleLinear<number, number>) => {
      const svg = svgRef.current;
      if (!svg || !data.length) return;

      const [mx] = d3.pointer(event, svg);
      const xDate = scaleX.invert(mx);
      const bisect = d3.bisector((d: TimeSeriesDatum) => new Date(d.date)).left;
      const index = bisect(data, xDate, 1);
      const d0 = data[index - 1];
      const d1 = data[index];

      if (!d0 || !d1) return;

      const closest =
        xDate.getTime() - new Date(d0.date).getTime() >
        new Date(d1.date).getTime() - xDate.getTime()
          ? d1
          : d0;

      setTooltip({
        x: scaleX(new Date(closest.date)),
        y: scaleY(closest.value),
        datum: closest,
      });
    },
    [data]
  );

  const handleMouseLeave = useCallback(() => {
    setTooltip(null);
  }, []);

  // D3 rendering
  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    if (!data.length || dimensions.width < 100) return;

    const margin = { top: 10, right: 20, bottom: 30, left: 55 };
    const innerWidth = dimensions.width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('width', dimensions.width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Scales
    const parseDate = (d: string) => new Date(d);
    const allDates = data.map((d) => parseDate(d.date));
    const allValues = data.flatMap((d) => [
      d.value,
      d.previousValue ?? 0,
    ]);

    const xScale = d3
      .scaleTime()
      .domain(d3.extent(allDates) as [Date, Date])
      .range([0, innerWidth]);

    const yScale = d3
      .scaleLinear()
      .domain([0, d3.max(allValues) ? d3.max(allValues)! * 1.1 : 100])
      .range([innerHeight, 0])
      .nice();

    // Grid lines
    g.append('g')
      .attr('class', 'grid')
      .selectAll('line')
      .data(yScale.ticks(5))
      .join('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', '#e2e8f0')
      .attr('stroke-dasharray', '3,3')
      .attr('opacity', 0.7);

    // X Axis
    const xAxis = d3
      .axisBottom(xScale)
      .ticks(Math.min(data.length, 8))
      .tickFormat((d) => {
        const date = new Date(d as Date);
        return format(date, 'dd MMM', { locale: fr });
      });

    g.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis)
      .call((g) => g.select('.domain').remove())
      .selectAll('text')
      .attr('fill', '#94a3b8')
      .attr('font-size', '11px');

    // Y Axis
    const yAxis = d3
      .axisLeft(yScale)
      .ticks(5)
      .tickFormat((d) => {
        const v = d as number;
        if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`;
        if (v >= 1000) return `${(v / 1000).toFixed(0)}K`;
        return v.toString();
      });

    g.append('g')
      .call(yAxis)
      .call((g) => g.select('.domain').remove())
      .selectAll('text')
      .attr('fill', '#94a3b8')
      .attr('font-size', '11px');

    // Area fill
    const area = d3
      .area<TimeSeriesDatum>()
      .x((d) => xScale(parseDate(d.date)))
      .y0(innerHeight)
      .y1((d) => yScale(d.value))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(data)
      .attr('fill', color)
      .attr('fill-opacity', areaOpacity)
      .attr('d', area);

    // Previous period line (dashed)
    if (data[0]?.previousValue !== undefined) {
      const prevLine = d3
        .line<TimeSeriesDatum>()
        .x((d) => xScale(parseDate(d.date)))
        .y((d) => yScale(d.previousValue ?? 0))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(data)
        .attr('fill', 'none')
        .attr('stroke', '#cbd5e1')
        .attr('stroke-width', 1.5)
        .attr('stroke-dasharray', '6,4')
        .attr('d', prevLine);
    }

    // Main line
    const line = d3
      .line<TimeSeriesDatum>()
      .x((d) => xScale(parseDate(d.date)))
      .y((d) => yScale(d.value))
      .curve(d3.curveMonotoneX);

    const linePath = g
      .append('path')
      .datum(data)
      .attr('fill', 'none')
      .attr('stroke', color)
      .attr('stroke-width', 2.5)
      .attr('stroke-linecap', 'round')
      .attr('stroke-linejoin', 'round')
      .attr('d', line);

    // Line animation
    const totalLength = linePath.node()?.getTotalLength() || 0;
    linePath
      .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
      .attr('stroke-dashoffset', totalLength)
      .transition()
      .duration(1200)
      .ease(d3.easeCubicOut)
      .attr('stroke-dashoffset', 0);

    // Interactive overlay for tooltips
    g.append('rect')
      .attr('width', innerWidth)
      .attr('height', innerHeight)
      .attr('fill', 'none')
      .attr('pointer-events', 'all')
      .on('mousemove', (event) => handleMouseMove(event, xScale, yScale))
      .on('mouseleave', handleMouseLeave);

    // Tooltip vertical line
    const tooltipLine = g
      .append('line')
      .attr('stroke', '#94a3b8')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '4,4')
      .attr('opacity', 0)
      .attr('y1', 0)
      .attr('y2', innerHeight);

    // Tooltip circle
    const tooltipCircle = g
      .append('circle')
      .attr('r', 4)
      .attr('fill', color)
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2)
      .attr('opacity', 0);

    // Update tooltip position
    const updateTooltip = () => {
      if (tooltip) {
        tooltipLine
          .attr('x1', tooltip.x)
          .attr('x2', tooltip.x)
          .attr('opacity', 1);

        tooltipCircle
          .attr('cx', tooltip.x)
          .attr('cy', tooltip.y)
          .attr('opacity', 1);
      } else {
        tooltipLine.attr('opacity', 0);
        tooltipCircle.attr('opacity', 0);
      }
    };

    // Use MutationObserver or direct DOM manipulation for tooltip
    // Since D3 and React state don't mix well, we use a custom approach
    const tooltipInterval = setInterval(updateTooltip, 50);
    return () => clearInterval(tooltipInterval);
  }, [data, dimensions, height, color, areaOpacity, handleMouseMove, handleMouseLeave]);

  return (
    <div ref={containerRef} className="chart-container">
      <svg ref={svgRef} />

      {/* Tooltip (React-managed) */}
      {tooltip && (
        <div
          className="tooltip z-50"
          style={{
            left: tooltip.x + 60,
            top: tooltip.y - 10,
            transform: 'translateX(-50%)',
          }}
        >
          <p className="font-medium text-white">
            {format(new Date(tooltip.datum.date), 'dd MMM yyyy', { locale: fr })}
          </p>
          <p className="mt-1 text-emerald-300">
            Actuel: {formatValue(tooltip.datum.value)}
          </p>
          {tooltip.datum.previousValue !== undefined && (
            <p className="text-slate-400">
              Précédent: {formatValue(tooltip.datum.previousValue)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
