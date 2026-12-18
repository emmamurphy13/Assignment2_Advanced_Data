<!--
@component
BarChart.svelte — Horizontal bar chart that handles negative values

Draws one group of bars per row, one bar per series, out from a zero line.
Negative values extend left, positive values right, so it works for
"% cheaper / % pricier" comparisons. Each bar has its value written at its
end, and hovering a bar shows a tooltip. A legend appears when there is more
than one series.

USAGE EXAMPLE:
<BarChart
  title="New homes vs. existing homes, price per square foot"
  rows={[
    { label: 'South', values: { drh: -8, len: -15 } },
    { label: 'Midwest', values: { drh: 1, len: 3 } },
  ]}
  series={[
    { key: 'drh', name: 'D.R. Horton', color: '#257de0' },
    { key: 'len', name: 'Lennar', color: '#f47230' },
  ]}
  format={(v) => `${v}%`}
  leftNote="Cheaper"
  rightNote="Pricier"
  source="Source: builder websites, Realtor.com"
/>
-->
<script>
  let {
    title = '',
    subtitle = '',
    rows = [], // [{ label, values: { [seriesKey]: number | null } }]
    series = [], // [{ key, name, color }]
    format = (v) => String(v), // turns a value into its label
    leftNote = '', // optional word under the negative side of the axis
    rightNote = '', // optional word under the positive side of the axis
    source = '',
  } = $props();

  let measured = $state(0); // the chart's width on the page (0 until measured, e.g. in tests)
  const width = $derived(measured > 0 ? measured : 640);
  let wrap = $state(); // the chart's container, measured to fit the chart to the page

  // Track the container's width (skipped where ResizeObserver doesn't exist, as in tests)
  $effect(() => {
    if (!wrap || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(
      ([entry]) => (measured = entry.contentRect.width)
    );
    observer.observe(wrap);
    return () => observer.disconnect();
  });

  const barHeight = 16;
  const barGap = 3;
  const rowGap = 14;
  const labelWidth = $derived(width < 480 ? 84 : 110);
  const valuePad = 44; // room for value labels at the bar ends
  const rowHeight = $derived(
    series.length * (barHeight + barGap) - barGap + rowGap
  );
  const height = $derived(rows.length * rowHeight);

  const values = $derived(
    rows
      .flatMap((r) => series.map((s) => r.values?.[s.key]))
      .filter((v) => v != null)
  );
  const min = $derived(Math.min(0, ...values));
  const max = $derived(Math.max(0, ...values));
  const plotLeft = $derived(labelWidth + (min < 0 ? valuePad : 0));
  const plotRight = $derived(width - (max > 0 ? valuePad : 8));
  /** Horizontal position for a value. */
  function x(v) {
    return plotLeft + ((v - min) / (max - min || 1)) * (plotRight - plotLeft);
  }

  let hovered = $state(null); // { row, s (series name), key, v, px, py }
</script>

<figure class="bar-chart">
  {#if title}<figcaption class="chart-title">{title}</figcaption>{/if}
  {#if subtitle}<p class="chart-subtitle">{subtitle}</p>{/if}

  {#if series.length > 1}
    <ul class="chart-legend">
      {#each series as s (s.key)}
        <li>
          <span class="legend-swatch" style:background={s.color}></span>{s.name}
        </li>
      {/each}
    </ul>
  {/if}

  <div class="chart-wrap" bind:this={wrap}>
    <svg
      {width}
      height={height + 30}
      role="img"
      aria-label={title || 'Bar chart'}
    >
      {#each rows as row, i (row.label)}
        {@const top = i * rowHeight}
        <text
          class="row-label"
          x={labelWidth - 8}
          y={top + (rowHeight - rowGap) / 2}
          dy="0.35em"
          text-anchor="end"
        >
          {row.label}
        </text>
        {#each series as s, j (s.key)}
          {@const v = row.values?.[s.key]}
          {#if v != null}
            {@const y = top + j * (barHeight + barGap)}
            {@const x0 = Math.min(x(0), x(v))}
            {@const w = Math.max(Math.abs(x(v) - x(0)), 1)}
            <rect
              class="bar"
              x={x0}
              {y}
              width={w}
              height={barHeight}
              rx="3"
              fill={s.color}
              opacity={hovered &&
              (hovered.row !== row.label || hovered.key !== s.key)
                ? 0.45
                : 1}
              role="presentation"
              onmouseenter={() =>
                (hovered = {
                  row: row.label,
                  s: s.name,
                  key: s.key,
                  v,
                  px: x(v),
                  py: y,
                })}
              onmouseleave={() => (hovered = null)}
            />
            <text
              class="value-label"
              x={v < 0 ? x(v) - 4 : x(v) + 4}
              y={y + barHeight / 2}
              dy="0.35em"
              text-anchor={v < 0 ? 'end' : 'start'}
            >
              {format(v)}
            </text>
          {/if}
        {/each}
      {/each}
      <line
        class="zero-line"
        x1={x(0)}
        x2={x(0)}
        y1="-4"
        y2={height - rowGap + 4}
      />
      {#if leftNote && min < 0}
        <text class="axis-note" x={x(0) - 6} y={height + 14} text-anchor="end"
          >← {leftNote}</text
        >
      {/if}
      {#if rightNote && max > 0}
        <text class="axis-note" x={x(0) + 6} y={height + 14} text-anchor="start"
          >{rightNote} →</text
        >
      {/if}
    </svg>
    {#if hovered}
      <div
        class="chart-tooltip"
        style:left="{hovered.px}px"
        style:top="{hovered.py - 6}px"
      >
        <strong>{hovered.row}</strong> · {hovered.s}: {format(hovered.v)}
      </div>
    {/if}
  </div>

  {#if source}<p class="chart-source">{source}</p>{/if}
</figure>

<style lang="scss">
  @use '$lib/styles' as *;

  .bar-chart {
    margin: var(--spacing-md) 0;
    font-family: var(--font-sans);
  }

  .chart-title {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    color: var(--color-dark);
    line-height: var(--leading-snug);
  }

  .chart-subtitle {
    font-size: var(--font-size-sm);
    color: var(--color-medium-gray);
    margin: var(--spacing-xxs) 0 0;
  }

  .chart-legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm);
    list-style: none;
    padding: 0;
    margin: var(--spacing-xs) 0;
    font-size: var(--font-size-sm);
    color: var(--color-text);

    li {
      display: flex;
      align-items: center;
      gap: 6px;
    }
  }

  .legend-swatch {
    width: 12px;
    height: 12px;
    border-radius: 3px;
  }

  .chart-wrap {
    position: relative;
    width: 100%;
    margin-top: var(--spacing-xs);
  }

  svg {
    display: block;
    overflow: visible;
  }

  .row-label {
    font-size: 13px;
    fill: var(--color-text);
  }

  .value-label {
    font-size: 12px;
    fill: var(--color-text);
    font-variant-numeric: tabular-nums;
  }

  .bar {
    transition: opacity 0.15s;
  }

  .zero-line {
    stroke: var(--color-medium-gray);
    stroke-width: 1;
  }

  .axis-note {
    font-size: 14px;
    font-weight: 700;
    fill: var(--color-text);
  }

  .chart-tooltip {
    position: absolute;
    transform: translate(-50%, -100%);
    background: var(--color-white);
    border: var(--border-width-thin) solid var(--color-border);
    box-shadow: 0 2px 6px var(--color-shadow);
    border-radius: 4px;
    padding: 4px 8px;
    font-size: var(--font-size-xs);
    white-space: nowrap;
    pointer-events: none;
    color: var(--color-text);
  }

  .chart-source {
    font-size: var(--font-size-xs);
    color: var(--color-medium-gray);
    margin: var(--spacing-xs) 0 0;
  }
</style>
