<!--
@component
DotPlot.svelte — Two dots per row, joined by a line (a "dumbbell" chart)

Compares two groups row by row: each row gets one dot per series on a shared
scale, with a line between them so the size of the gap is what the eye reads.
The value is written beside each dot (the lower one to its left, the higher
one to its right), and hovering a dot shows a tooltip, with the number of
cases behind it when `counts` is given. A row with `emphasis: true` (e.g. a
national total) gets a bold label and a rule under it.

USAGE EXAMPLE:
<DotPlot
  title="At risk of losing CDBG money"
  rows={[
    { label: 'U.S.', values: { with: 20, without: 28 }, emphasis: true },
    { label: 'West', values: { with: 31, without: 49 }, counts: { with: 119, without: 197 } },
  ]}
  series={[
    { key: 'with', name: 'With builder homes', color: '#258f6e' },
    { key: 'without', name: 'Without', color: '#9a9a9a' },
  ]}
  format={(v) => `${v}%`}
  countLabel="places"
  source="Source: HUD"
/>
-->
<script>
  let {
    title = '',
    subtitle = '',
    rows = [], // [{ label, values: { [seriesKey]: number | null }, counts?: { [seriesKey]: number }, emphasis?: boolean }]
    series = [], // [{ key, name, color }], usually two
    format = (v) => String(v), // turns a value into its label
    formatTick = null, // optional label for axis ticks (defaults to format)
    max = null, // optional top of the scale; otherwise the largest value, rounded up to a tick
    tickStep = 10, // distance between axis ticks
    countLabel = '', // word for the counts in the tooltip, e.g. "places"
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

  const rowHeight = 40;
  const axisHeight = 24;
  const dotRadius = 7;
  const labelWidth = $derived(width < 480 ? 84 : 110);
  const valuePad = 40; // room for value labels beside the dots

  const values = $derived(
    rows
      .flatMap((r) => series.map((s) => r.values?.[s.key]))
      .filter((v) => v != null)
  );
  const top = $derived(
    max ?? Math.ceil(Math.max(tickStep, ...values) / tickStep) * tickStep
  );
  const ticks = $derived(
    Array.from(
      { length: Math.floor(top / tickStep) + 1 },
      (_, i) => i * tickStep
    )
  );
  const plotLeft = $derived(labelWidth + valuePad);
  const plotRight = $derived(width - valuePad);
  /** Horizontal position for a value. */
  function x(v) {
    return plotLeft + (v / (top || 1)) * (plotRight - plotLeft);
  }
  const height = $derived(axisHeight + rows.length * rowHeight);
  const tickText = $derived(formatTick ?? format);

  let hovered = $state(null); // { row, s (series name), key, v, n, px, py }
</script>

<figure class="dot-plot">
  {#if title}<figcaption class="chart-title">{title}</figcaption>{/if}
  {#if subtitle}<p class="chart-subtitle">{subtitle}</p>{/if}

  {#if series.length > 1}
    <ul class="chart-legend">
      {#each series as s (s.key)}
        <li>
          <span class="legend-dot" style:background={s.color}></span>{s.name}
        </li>
      {/each}
    </ul>
  {/if}

  <div class="chart-wrap" bind:this={wrap}>
    <svg {width} {height} role="img" aria-label={title || 'Dot plot'}>
      {#each ticks as t (t)}
        <line
          class="grid-line"
          x1={x(t)}
          x2={x(t)}
          y1={axisHeight - 6}
          y2={height}
        />
        <text class="tick-label" x={x(t)} y="10" text-anchor="middle"
          >{tickText(t)}</text
        >
      {/each}

      {#each rows as row, i (row.label)}
        {@const cy = axisHeight + i * rowHeight + rowHeight / 2}
        {@const shown = series.filter((s) => row.values?.[s.key] != null)}
        {@const vals = shown.map((s) => row.values[s.key])}
        {@const lo = Math.min(...vals)}
        {@const hi = Math.max(...vals)}
        <text
          class="row-label"
          class:is-emphasis={row.emphasis}
          x={labelWidth - 8}
          y={cy}
          dy="0.35em"
          text-anchor="end"
        >
          {row.label}
        </text>
        {#if row.emphasis && i < rows.length - 1}
          <line
            class="emphasis-rule"
            x1="0"
            x2={width}
            y1={cy + rowHeight / 2}
            y2={cy + rowHeight / 2}
          />
        {/if}
        {#if shown.length > 1}
          <line class="gap-line" x1={x(lo)} x2={x(hi)} y1={cy} y2={cy} />
        {/if}
        <!-- drawn last-to-first so the first series sits on top when dots overlap -->
        {#each [...shown].reverse() as s, j (s.key)}
          {@const v = row.values[s.key]}
          {@const isLow =
            shown.length > 1 && (v < hi || (lo === hi && j === 0))}
          <circle
            class="dot"
            cx={x(v)}
            {cy}
            r={dotRadius}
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
                n: row.counts?.[s.key],
                px: x(v),
                py: cy - dotRadius,
              })}
            onmouseleave={() => (hovered = null)}
          />
          <text
            class="value-label"
            class:is-emphasis={row.emphasis}
            x={isLow ? x(v) - dotRadius - 5 : x(v) + dotRadius + 5}
            y={cy}
            dy="0.35em"
            text-anchor={isLow ? 'end' : 'start'}
          >
            {format(v)}
          </text>
        {/each}
      {/each}
    </svg>
    {#if hovered}
      <div
        class="chart-tooltip"
        style:left="{hovered.px}px"
        style:top="{hovered.py - 6}px"
      >
        <strong>{hovered.row}</strong> · {hovered.s}: {format(hovered.v)}
        {#if hovered.n != null}
          ({hovered.n.toLocaleString('en-US')}{countLabel
            ? ` ${countLabel}`
            : ''}){/if}
      </div>
    {/if}
  </div>

  {#if source}<p class="chart-source">{source}</p>{/if}
</figure>

<style lang="scss">
  @use '$lib/styles' as *;

  .dot-plot {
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

  .legend-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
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

  .grid-line {
    stroke: var(--color-border);
    stroke-width: 1;
  }

  .tick-label {
    font-size: 11px;
    fill: var(--color-medium-gray);
    font-variant-numeric: tabular-nums;
  }

  .row-label {
    font-size: 13px;
    fill: var(--color-text);

    &.is-emphasis {
      font-weight: var(--font-weight-bold);
      fill: var(--color-dark);
    }
  }

  .emphasis-rule {
    stroke: var(--color-medium-gray);
    stroke-width: 1;
  }

  .gap-line {
    stroke: #c9c9c9;
    stroke-width: 4;
    stroke-linecap: round;
  }

  .dot {
    stroke: var(--color-white);
    stroke-width: 2;
    transition: opacity 0.15s;
  }

  .value-label {
    font-size: 12px;
    fill: var(--color-text);
    font-variant-numeric: tabular-nums;

    &.is-emphasis {
      font-weight: var(--font-weight-bold);
    }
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
