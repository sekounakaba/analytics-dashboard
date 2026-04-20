'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';

interface BarChartDataPoint {
  label: string;
  value: number;
  previousValue: number;
}

interface BarChartProps {
  data: BarChartDataPoint[];
  height?: number;
  color?: string;
  formatValue?: (value: number) => string;
}

interface TooltipInfo {
  x: number;
  y: number;
  datum: BarChartDataPoint;
}

export default function BarChart({
  data,
  height = 280,
  color = '#3b82f6',
  formatValue = (v) => `€${(v / 1000).toFixed(1)}K`,
}: BarChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipInfo | null>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height });

  // Responsive resize
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setDimensions({ width: entry.contentRect.width, height });
      }
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [height]);

  const handleMouseOver = useCallback((event: MouseEvent, datum: BarChartDataPoint, barX: number, barY: number) => {
    setTooltip({ x: barX, y: barY, datum });
  }, []);

  const handleMouseOut = useCallback(() => {
    setTooltip(null);
  }, []);

  // D3 rendering
  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    if (!data.length || dimensions.width < 100) return;

    const margin = { top: 10, right: 20, bottom: 50, left: 55 };
    const innerWidth = dimensions.width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('width', dimensions.width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const allValues = data.flatMap((d) => [d.value, d.previousValue]);
    const maxValue = d3.max(allValues) || 100;

    // Scales
    const xScale = d3
      .scaleBand()
      .domain(data.map((d) => d.label))
      .range([0, innerWidth])
      .padding(0.35);

    const yScale = d3
      .scaleLinear()
      .domain([0, maxValue * 1.15])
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
    g.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale).tickSize(0))
      .call((g) => g.select('.domain').remove())
      .selectAll('text')
      .attr('fill', '#94a3b8')
      .attr('font-size', '10px')
      .attr('transform', 'rotate(-25)')
      .style('text-anchor', 'end')
      .text((d) => {
        const label = d as string;
        return label.length > 12 ? `${label.substring(0, 12)}…` : label;
      });

    // Y Axis
    g.append('g')
      .call(
        d3
          .axisLeft(yScale)
          .ticks(5)
          .tickFormat((d) => {
            const v = d as number;
            if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`;
            if (v >= 1000) return `${(v / 1000).toFixed(0)}K`;
            return v.toString();
          })
      )
      .call((g) => g.select('.domain').remove())
      .selectAll('text')
      .attr('fill', '#94a3b8')
      .attr('font-size', '11px');

    // Previous period bars
    g.selectAll('.bar-previous')
      .data(data)
      .join('rect')
      .attr('class', 'bar-previous')
      .attr('x', (d) => xScale(d.label) + xScale.bandwidth() * 0.55)
      .attr('width', xScale.bandwidth() * 0.4)
      .attr('y', innerHeight)
      .attr('height', 0)
      .attr('fill', '#e2e8f0')
      .attr('rx', 3)
      .attr('opacity', 0.7)
      .transition()
      .duration(800)
      .delay((_, i) => i * 50)
      .ease(d3.easeCubicOut)
      .attr('y', (d) => yScale(d.previousValue))
      .attr('height', (d) => Math.max(0, innerHeight - yScale(d.previousValue)));

    // Current period bars
    const currentBars = g
      .selectAll('.bar-current')
      .data(data)
      .join('rect')
      .attr('class', 'bar-current')
      .attr('x', (d) => xScale(d.label))
      .attr('width', xScale.bandwidth() * 0.4)
      .attr('y', innerHeight)
      .attr('height', 0)
      .attr('fill', color)
      .attr('rx', 3)
      .style('cursor', 'pointer');

    currentBars
      .transition()
      .duration(800)
      .delay((_, i) => i * 50)
      .ease(d3.easeCubicOut)
      .attr('y', (d) => yScale(d.value))
      .attr('height', (d) => Math.max(0, innerHeight - yScale(d.value)));

    // Hover interactions
    currentBars
      .on('mouseover', function (event, d) {
        d3.select(this).attr('opacity', 0.8);
        const [x, y] = d3.pointer(event, svgRef.current!);
        handleMouseOver(event, d, x + 10, y - 10);
      })
      .on('mouseout', function () {
        d3.select(this).attr('opacity', 1);
        handleMouseOut();
      });

    // Value labels on top of bars
    g.selectAll('.bar-label')
      .data(data)
      .join('text')
      .attr('class', 'bar-label')
      .attr('x', (d) => xScale(d.label) + xScale.bandwidth() * 0.2)
      .attr('y', (d) => yScale(d.value) - 6)
      .attr('text-anchor', 'middle')
      .attr('fill', '#475569')
      .attr('font-size', '10px')
      .attr('font-weight', '500')
      .attr('opacity', 0)
      .text((d) => formatValue(d.value))
      .transition()
      .duration(400)
      .delay((_, i) => 600 + i * 50)
      .attr('opacity', 1);
  }, [data, dimensions, height, color, formatValue, handleMouseOver, handleMouseOut]);

  return (
    <div ref={containerRef} className="chart-container">
      <svg ref={svgRef} />

      {/* Tooltip */}
      {tooltip && (
        <div
          className="tooltip z-50"
          style={{
            left: tooltip.x,
            top: tooltip.y,
          }}
        >
          <p className="font-medium text-white">{tooltip.datum.label}</p>
          <p className="mt-1 text-blue-300">
            Actuel: {formatValue(tooltip.datum.value)}
          </p>
          <p className="text-slate-400">
            Précédent: {formatValue(tooltip.datum.previousValue)}
          </p>
          {tooltip.datum.previousValue > 0 && (
            <p className={`mt-1 ${tooltip.datum.value >= tooltip.datum.previousValue ? 'text-emerald-300' : 'text-red-300'}`}>
              {tooltip.datum.value >= tooltip.datum.previousValue ? '↑' : '↓'}{' '}
              {Math.abs(((tooltip.datum.value - tooltip.datum.previousValue) / tooltip.datum.previousValue) * 100).toFixed(1)}%
            </p>
          )}
        </div>
      )}
    </div>
  );
}
