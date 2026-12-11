<!--
@component
LineChart.svelte — Lines over time with a reference line, end labels and a hover readout

Each series is drawn as a line and named at its right-hand end, so no legend
is needed. Hovering anywhere on the chart shows a vertical guide and every
series' value for that month. An optional reference line (e.g. 100 for an
index) is drawn and labeled.

USAGE EXAMPLE:
<LineChart
  title="Existing homes for sale"
  labels={['2019-12', '2020-01', '2020-02']}
  series={[
    { name: 'The most', values: [100, 96, 91], color: '#0e3d7e' },
    { name: 'None', values: [100, 97, 95], color: '#9c9c9c' },
  ]}
  reference={{ value: 100, label: '2019 level' }}
  format={(v) => v.toFixed(0)}
/>
-->
<script>
  let {
    title = '',
    subtitle = '',
    labels = [], // x-axis labels, one per value ("2019-12")
    series = [], // [{ name, values: number[], color }]
    reference = null, // { value, label } — optional horizontal reference line
    format = (v) => String(v), // turns a value into its label
    formatLabel = (l) => l, // turns an x label into readable text
    formatTick = (t) => String(t), // turns a y-axis tick into its label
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
  const height = 300;
  const margin = $derived({
    top: 12,
    right: width < 480 ? 92 : 130,
    bottom: 26,
    left: 42,
  });

  const allValues = $derived(
    [...series.flatMap((s) => s.values), reference?.value].filter(
      (v) => v != null && !Number.isNaN(v)
    )
  );
  // A round tick step (1, 2, 5, 10, 20, 25, 50 …) giving about four gaps
  const yStep = $derived.by(() => {
    const range = Math.max(...allValues) - Math.min(...allValues) || 1;
    const raw = range / 4;
    const power = 10 ** Math.floor(Math.log10(raw));
    return (
      [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ??
      10 * power
    );
  });
  const yMin = $derived(Math.floor(Math.min(...allValues) / yStep) * yStep);
  const yMax = $derived(Math.ceil(Math.max(...allValues) / yStep) * yStep);
  const yTicks = $derived.by(() => {
    const ticks = [];
    for (let v = yMin; v <= yMax + yStep / 2; v += yStep)
      ticks.push(Math.round(v * 100) / 100);
    return ticks;
  });

  /** Horizontal position for the i-th label. */
  function x(i) {
    return (
      margin.left +
      (i / Math.max(labels.length - 1, 1)) *
        (width - margin.left - margin.right)
    );
  }

  /** Vertical position for a value. */
  function y(v) {
    return (
      margin.top +
      (1 - (v - yMin) / (yMax - yMin || 1)) *
        (height - margin.top - margin.bottom)
    );
  }

  /** SVG path for one series, skipping missing values. */
  function path(values) {
    let d = '';
    let pen = false;
    values.forEach((v, i) => {
      if (v == null || Number.isNaN(v)) {
        pen = false;
        return;
      }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  }

  // Year ticks: one per January (or the first label if there's no January)
  const xTicks = $derived.by(() => {
    const ticks = labels
      .map((l, i) => ({ l, i }))
      .filter(({ l }) => l.endsWith('-01'));
    return ticks.length ? ticks : labels.length ? [{ l: labels[0], i: 0 }] : [];
  });

  // End labels, nudged apart so they don't overlap
  const endLabels = $derived.by(() => {
    const items = series
      .map((s) => ({ name: s.name, color: s.color, v: s.values.at(-1) }))
      .filter((d) => d.v != null)
      .map((d) => ({ ...d, y: y(d.v) }))
      .sort((a, b) => a.y - b.y);
    for (let i = 1; i < items.length; i++) {
      if (items[i].y - items[i - 1].y < 14) items[i].y = items[i - 1].y + 14;
    }
    return items;
  });

  let hoverIndex = $state(null);

  function handleMove(event) {
    const rect = event.currentTarget.ownerSVGElement.getBoundingClientRect(); // the whole chart's position on screen
    const px = event.clientX - rect.left;
    const i = Math.round(
      ((px - margin.left) / (width - margin.left - margin.right)) *
        (labels.length - 1)
    );
    hoverIndex = Math.max(0, Math.min(labels.length - 1, i));
  }
</script>

<figure class="line-chart">
  {#if title}<figcaption class="chart-title">{title}</figcaption>{/if}
  {#if subtitle}<p class="chart-subtitle">{subtitle}</p>{/if}

  <div class="chart-wrap" bind:this={wrap}>
    <svg {width} {height} role="img" aria-label={title || 'Line chart'}>
      {#each yTicks as t, i (i)}
        <line
          class="grid"
          x1={margin.left}
          x2={width - margin.right}
          y1={y(t)}
          y2={y(t)}
        />
        <text
          class="tick"
          x={margin.left - 6}
          y={y(t)}
          dy="0.35em"
          text-anchor="end">{formatTick(t)}</text
        >
      {/each}
      {#each xTicks as t (t.i)}
        <text class="tick" x={x(t.i)} y={height - 6} text-anchor="middle"
          >{t.l.slice(0, 4)}</text
        >
      {/each}

      {#if reference}
        <line
          class="reference"
          x1={margin.left}
          x2={width - margin.right}
          y1={y(reference.value)}
          y2={y(reference.value)}
        />
        <text
          class="reference-label"
          x={margin.left + 4}
          y={y(reference.value) - 5}>{reference.label}</text
        >
      {/if}

      {#each series as s (s.name)}
        <path
          d={path(s.values)}
          fill="none"
          stroke={s.color}
          stroke-width="2"
          stroke-linejoin="round"
        />
      {/each}

      {#each endLabels as d (d.name)}
        <text
          class="end-label"
          x={width - margin.right + 6}
          y={d.y}
          dy="0.35em"
        >
          <tspan class="end-value">{format(d.v)}</tspan>
          {d.name}
        </text>
      {/each}

      {#if hoverIndex != null}
        <line
          class="guide"
          x1={x(hoverIndex)}
          x2={x(hoverIndex)}
          y1={margin.top}
          y2={height - margin.bottom}
        />
        {#each series as s (s.name)}
          {#if s.values[hoverIndex] != null}
            <circle
              cx={x(hoverIndex)}
              cy={y(s.values[hoverIndex])}
              r="4"
              fill={s.color}
              stroke="#fff"
              stroke-width="2"
            />
          {/if}
        {/each}
      {/if}

      <rect
        class="hit-area"
        x={margin.left}
        y={margin.top}
        width={Math.max(width - margin.left - margin.right, 0)}
        height={height - margin.top - margin.bottom}
        role="presentation"
        onmousemove={handleMove}
        onmouseleave={() => (hoverIndex = null)}
      />
    </svg>

    {#if hoverIndex != null}
      <div
        class="chart-tooltip"
        class:flip={x(hoverIndex) > width / 2}
        style:left="{x(hoverIndex)}px"
        style:top="{margin.top}px"
      >
        <strong>{formatLabel(labels[hoverIndex])}</strong>
        {#each series as s (s.name)}
          <div class="tt-row">
            <span class="tt-swatch" style:background={s.color}></span>{s.name}: {format(
              s.values[hoverIndex]
            )}
          </div>
        {/each}
      </div>
    {/if}
  </div>

  {#if source}<p class="chart-source">{source}</p>{/if}
</figure>

<style lang="scss">
  @use '$lib/styles' as *;

  .line-chart {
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

  .chart-wrap {
    position: relative;
    width: 100%;
    margin-top: var(--spacing-xs);
  }

  svg {
    display: block;
    overflow: visible;
  }

  .grid {
    stroke: var(--color-border);
    stroke-width: 1;
  }

  .tick {
    font-size: 11px;
    fill: var(--color-medium-gray);
  }

  .reference {
    stroke: var(--color-medium-gray);
    stroke-dasharray: 3 3;
  }

  .reference-label {
    font-size: 11px;
    fill: var(--color-medium-gray);
  }

  .end-label {
    font-size: 12px;
    fill: var(--color-text);
  }

  .end-value {
    font-weight: var(--font-weight-bold);
  }

  .guide {
    stroke: var(--color-medium-gray);
    stroke-width: 1;
  }

  .hit-area {
    fill: transparent;
    cursor: crosshair;
  }

  .chart-tooltip {
    position: absolute;
    transform: translateX(10px);
    background: var(--color-white);
    border: var(--border-width-thin) solid var(--color-border);
    box-shadow: 0 2px 6px var(--color-shadow);
    border-radius: 4px;
    padding: 6px 8px;
    font-size: var(--font-size-xs);
    line-height: 1.5;
    white-space: nowrap;
    pointer-events: none;
    color: var(--color-text);

    &.flip {
      transform: translateX(calc(-100% - 10px));
    }
  }

  .tt-swatch {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-right: 5px;
  }

  .chart-source {
    font-size: var(--font-size-xs);
    color: var(--color-medium-gray);
    margin: var(--spacing-xs) 0 0;
  }
</style>
