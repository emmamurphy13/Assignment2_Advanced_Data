<script>
  import { base } from '$app/paths';
  import ArticleHeader from '$lib/components/Article/ArticleHeader.svelte';
  import ArticleBody from '$lib/components/Article/ArticleBody.svelte';
  import Map from '$lib/components/Maps/Map.svelte';
  import MapLayer from '$lib/components/Maps/MapLayer.svelte';
  import Legend from '$lib/components/Maps/Legend.svelte';
  import CountyCard from '$lib/components/Data/CountyCard.svelte';
  import BarChart from '$lib/components/Data/BarChart.svelte';
  import DotPlot from '$lib/components/Data/DotPlot.svelte';
  import LineChart from '$lib/components/Data/LineChart.svelte';
  import {
    BUILDER_NAMES,
    STATE_BLUES,
    ratioColor,
    ratioWords,
    dollars,
    count,
    apDate,
  } from '$lib/format.js';

  let { data } = $props();
  const countyMap = data.countyMap;
  const states = data.states;
  const counties = data.counties;
  const regions = data.regions;
  const regionShares = data.regionShares;
  const trend = data.trend;
  const buildNow = data.buildNow;
  const meta = data.meta;

  const SHARE_URL = 'https://emmamurphy13.github.io/built-to-sell/';
  const SHARE_TEXT =
    'Where the biggest homebuilders sell new homes for less than used ones';

  // ---------- Map ----------
  // Each county is shaded by how many D.R. Horton and Lennar homes are for
  // sale there per 1,000 residents: both together, or one builder.
  // Toll Brothers is not shaded on the map (it is in each county's details panel).
  const MAP_VIEWS = [
    { key: 'all', label: 'Both builders' },
    { key: 'drh', label: BUILDER_NAMES.drh },
    { key: 'len', label: BUILDER_NAMES.len },
  ];
  let mapView = $state('all');

  // Only counties where the chosen builder(s) have homes for sale
  const viewFilter = $derived(['has', `n_${mapView}`]);

  // The gradient: light green for a few homes per 1,000 residents, dark green
  // for 0.5 or more. Most counties have under 0.5; the busiest have about 2.
  const PER_1000_STOPS = [
    { value: 0, color: '#e3f2ea' },
    { value: 0.25, color: '#5fb48f' },
    { value: 0.5, color: '#0f5a42' },
  ];

  // Homes for sale per 1,000 residents, as a MapLibre expression
  const per1000 = $derived([
    '/',
    ['*', ['get', `n_${mapView}`], 1000],
    ['get', 'pop'],
  ]);

  const countyFill = $derived([
    'interpolate',
    ['linear'],
    per1000,
    ...PER_1000_STOPS.flatMap((stop) => [stop.value, stop.color]),
  ]);

  // Totals for the counties currently shown
  const mapStats = $derived.by(() => {
    let shown = 0;
    let homes = 0;
    let compared = 0;
    let cheaper = 0;
    for (const f of countyMap.features) {
      const p = f.properties;
      if (p[`n_${mapView}`] == null) continue;
      shown += 1;
      homes += p[`n_${mapView}`];
      compared += p[`m_${mapView}`] ?? 0;
      cheaper += p[`k_${mapView}`] ?? 0;
    }
    return {
      shown,
      homes,
      cheaper: compared ? Math.round((cheaper / compared) * 100) : null,
    };
  });

  let mapWidth = $state(0); // the map's width and height, to keep the county box inside it
  let mapHeight = $state(0);
  let hovered = $state(null);
  let pinned = $state(null);
  let tipX = $state(0);
  let tipY = $state(0);
  let pinX = $state(0);
  let pinY = $state(0);

  function handleMousemove(e) {
    if (!e.features?.length) return;
    hovered = e.features[0].properties;
    tipX = e.originalEvent.offsetX;
    tipY = e.originalEvent.offsetY;
  }

  function handleMouseleave() {
    hovered = null;
  }

  function handleClick(feature) {
    pinned = feature.properties;
    pinX = tipX;
    pinY = tipY;
  }

  // A clicked county stays open until it's closed, so readers can reach its button
  const shownCounty = $derived(pinned ?? hovered);
  const shownX = $derived(pinned ? pinX : tipX);
  const shownY = $derived(pinned ? pinY : tipY);

  // What the county box calls the builders in the current view
  const tipBuilderName = $derived(
    mapView === 'all' ? 'national builder' : BUILDER_NAMES[mapView]
  );

  // Open a county: zoom the map to it and show its details below the map.
  // `scrollTo` is the element to bring into view afterward.
  function openCounty(fips, scrollTo = 'county-panel') {
    const county = byFips[fips];
    if (!county) return;
    choose(county);
    pinned = null;
    requestAnimationFrame(() =>
      document
        .getElementById(scrollTo)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    );
  }

  // ---------- State map ----------
  // Each state is shaded by one of two figures: D.R. Horton, Lennar and Toll
  // Brothers homes for sale per 100,000 residents (`h`), or construction
  // workers' median yearly pay (`p`).
  // Builder homes view: states split at the middle state among those with
  // national builder homes (the median homes per 100,000 residents). States
  // with none fall in the light half.
  const builderStateRates = states.features
    .map((f) => f.properties)
    .filter((p) => p.n > 0)
    .map((p) => p.h)
    .sort((a, b) => a - b);
  const half = builderStateRates.length / 2;
  const homesCutoff =
    builderStateRates.length % 2
      ? builderStateRates[Math.floor(half)]
      : (builderStateRates[half - 1] + builderStateRates[half]) / 2;
  const STATE_HOMES_BINS = [
    {
      max: homesCutoff,
      color: STATE_BLUES[0],
      label: 'States with the least homes on the market from national builders',
    },
    {
      max: Infinity,
      color: STATE_BLUES[1],
      label: 'States with the most homes on the market from national builders',
    },
  ];

  // Pay view: states split at the middle state's construction pay (the
  // median of all states and D.C.). The lower-paid half is dark.
  const statePays = states.features
    .map((f) => f.properties.p)
    .filter((p) => p != null)
    .sort((a, b) => a - b);
  const payHalf = statePays.length / 2;
  const payCutoff =
    statePays.length % 2
      ? statePays[Math.floor(payHalf)]
      : (statePays[payHalf - 1] + statePays[payHalf]) / 2;
  const STATE_PAY_BINS = [
    {
      max: payCutoff,
      color: STATE_BLUES[1],
      label: 'States that pay construction workers below the median',
    },
    {
      max: Infinity,
      color: STATE_BLUES[0],
      label: 'States that pay construction workers above the median',
    },
  ];

  const STATE_VIEWS = [
    {
      key: 'h',
      label: 'National builder homes',
      title: 'National builder homes for sale per 100,000 residents',
      bins: STATE_HOMES_BINS,
    },
    {
      key: 'p',
      label: 'Construction pay',
      title: "Construction workers' median yearly pay",
      bins: STATE_PAY_BINS,
    },
  ];
  let stateView = $state('h');
  const stateViewInfo = $derived(STATE_VIEWS.find((v) => v.key === stateView));

  // A MapLibre step expression: the color of the bin the state's value falls in
  const stateFill = $derived([
    'step',
    ['get', stateView],
    stateViewInfo.bins[0].color,
    ...stateViewInfo.bins
      .slice(0, -1)
      .flatMap((bin, i) => [bin.max, stateViewInfo.bins[i + 1].color]),
  ]);

  let stateMapWidth = $state(0);
  let stateMapHeight = $state(0);
  let hoveredState = $state(null);
  let stateTipX = $state(0);
  let stateTipY = $state(0);

  function handleStateMousemove(e) {
    if (!e.features?.length) return;
    hoveredState = e.features[0].properties;
    stateTipX = e.originalEvent.offsetX;
    stateTipY = e.originalEvent.offsetY;
  }

  // ---------- Where the builders are ----------
  // The % of builder homes for sale in each region: all three builders
  // together, or one builder
  const SHARE_VIEWS = [
    { key: 'all', label: 'All national builders', color: '#258f6e' },
    { key: 'drh', label: BUILDER_NAMES.drh, color: '#257de0' },
    { key: 'len', label: BUILDER_NAMES.len, color: '#f47230' },
    { key: 'toll', label: BUILDER_NAMES.toll, color: '#7a5aa6' },
  ];
  let shareView = $state('all');
  const shareViewInfo = $derived(SHARE_VIEWS.find((v) => v.key === shareView));

  const shareSeries = $derived([
    {
      key: 'homes',
      name: `Share of ${shareView === 'all' ? 'national builder' : shareViewInfo.label} homes for sale`,
      color: shareViewInfo.color,
    },
  ]);

  // Regions from most to least building in the chosen view
  const shareRows = $derived(
    [...regionShares]
      .sort((a, b) => b[shareView] - a[shareView] || b.all - a.all)
      .map((r) => ({
        label: r.region,
        values: { homes: r[shareView] },
      }))
  );

  // ---------- Region chart ----------
  const REGION_ORDER = ['Northeast', 'Midwest', 'South', 'West']; // no whole-U.S. bar
  const regionRows = REGION_ORDER.map((region) => {
    const values = {};
    for (const [code, name] of Object.entries(BUILDER_NAMES)) {
      if (code === 'toll') continue;
      const row = regions.find(
        (r) => r.builder === name && r.region === region
      );
      values[code] =
        row?.ratio == null ? null : Math.round((row.ratio - 1) * 100);
    }
    return { label: region, values };
  }).filter((row) => Object.values(row.values).some((v) => v != null));

  const builderSeries = [
    { key: 'drh', name: 'D.R. Horton', color: '#257de0' },
    { key: 'len', name: 'Lennar', color: '#f47230' },
  ];

  // ---------- Build Now chart ----------
  // % of cities and urban counties at risk of losing CDBG money under the
  // Build Now Act (ROAD to Housing Act), with and without D.R. Horton or
  // Lennar homes for sale, by region, from the highest share at risk
  // (without builder homes) to the lowest
  const buildNowRows = buildNow
    .filter((r) => r.region !== 'All')
    .sort((a, b) => b.without - a.without)
    .map((r) => ({
      label: r.region,
      values: { with: r.with, without: r.without },
      counts: { with: r.n_with, without: r.n_without },
    }));
  // The Build Now figures the story's text quotes, by region (they change
  // a little each week as the builders' homes come and go)
  const buildNowBy = Object.fromEntries(
    (buildNow ?? []).map((r) => [r.region, r])
  );

  // A number of percentage points in words for the story text: AP style
  // spells out one through nine ("eight"), and uses figures from 10 up
  const SMALL_NUMBERS = [
    'zero',
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
  ];
  function pointsWord(n) {
    const rounded = Math.round(n);
    return rounded >= 0 && rounded < 10 ? SMALL_NUMBERS[rounded] : `${rounded}`;
  }

  const buildNowSeries = [
    {
      key: 'with',
      name: 'With D.R. Horton or Lennar homes for sale',
      color: '#258f6e',
    },
    { key: 'without', name: 'Without them', color: '#9a9a9a' },
  ];

  // ---------- Resale price trend chart ----------
  const TREND_GROUPS = [
    {
      key: 'No D.R. Horton or Lennar homes',
      name: 'None',
      color: '#9c9c9c',
    },
    { key: 'Some', name: 'Some', color: '#84b9f3' },
    { key: 'The most', name: 'Most', color: '#0e3d7e' },
  ];
  const trendSeries = $derived(
    TREND_GROUPS.filter((g) => trend.series?.all?.[g.key]).map((g) => ({
      name: g.name,
      color: g.color,
      values: trend.series.all[g.key],
    }))
  );

  // ---------- County search on the map ----------
  const byFips = Object.fromEntries(counties.map((c) => [c.f, c]));
  const shapeByFips = Object.fromEntries(
    countyMap.features.map((f) => [f.properties.f, f])
  );

  let query = $state('');
  let selected = $state(null);
  let activeIndex = $state(-1); // the highlighted suggestion, for arrow keys

  // Every county can be searched. Names starting with the search come first.
  const results = $derived.by(() => {
    if (selected) return [];
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const starts = [];
    const contains = [];
    for (const c of counties) {
      const name = c.name.toLowerCase();
      if (name.startsWith(q)) starts.push(c);
      else if (name.includes(q)) contains.push(c);
    }
    return [...starts, ...contains].slice(0, 8);
  });

  // All three builders' homes for sale in a county
  const builderHomes = (county) =>
    Object.values(county.b ?? {}).reduce((sum, b) => sum + (b.n ?? 0), 0);

  function choose(county) {
    selected = county;
    query = county.name;
    activeIndex = -1;
    if (!shapeByFips[county.f]) loadOutlines();
  }

  function clearCounty() {
    selected = null;
    query = '';
    activeIndex = -1;
  }

  function handleSearchKeydown(e) {
    if (e.key === 'ArrowDown' && results.length) {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % results.length;
    } else if (e.key === 'ArrowUp' && results.length) {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + results.length) % results.length;
    } else if (e.key === 'Enter' && results.length) {
      e.preventDefault();
      openCounty(results[Math.max(activeIndex, 0)].f, 'map');
    } else if (e.key === 'Escape') {
      clearCounty();
    }
  }

  // Outlines of counties that aren't shaded, loaded only when one is searched
  let otherOutlines = $state(null);
  let outlinesRequested = false;
  async function loadOutlines() {
    if (outlinesRequested) return;
    outlinesRequested = true;
    try {
      const res = await fetch(`${base}/data/county_outlines.geojson`);
      if (!res.ok) return;
      const geo = await res.json();
      otherOutlines = Object.fromEntries(
        geo.features.map((f) => [f.properties.f, f])
      );
    } catch {
      outlinesRequested = false; // try again next time
    }
  }

  // The county's box [[west, south], [east, north]] for the map to zoom to
  function boundsFor(county) {
    if (!county.bb) return null;
    const [west, south, east, north] = county.bb;
    return [
      [west, south],
      [east, north],
    ];
  }

  const focusBounds = $derived(selected ? boundsFor(selected) : null);

  // The chosen county's outline, drawn on top of the map
  const highlight = $derived.by(() => {
    const shape =
      selected && (shapeByFips[selected.f] ?? otherOutlines?.[selected.f]);
    return { type: 'FeatureCollection', features: shape ? [shape] : [] };
  });

  // ---------- Top builder markets ----------
  // The counties with the most D.R. Horton and Lennar activity, ranked two ways
  const MIN_HOMES_FOR_SHARE = 50; // the share ranking skips counties with only a handful of builder homes
  const RANKINGS = [
    { key: 'homes', label: 'Most builder homes' },
    { key: 'share', label: 'Biggest share of the market' },
  ];
  let ranking = $state('homes');

  const marketRows = countyMap.features.map((f) => {
    const p = f.properties;
    const county = byFips[p.f];
    return {
      f: p.f,
      name: p.nm,
      homes: p.n_all,
      ratio: p.r_all,
      share: county?.share ?? null,
      region: county?.region ?? '',
    };
  });

  const topMarkets = $derived(
    ranking === 'homes'
      ? [...marketRows].sort((a, b) => b.homes - a.homes).slice(0, 10)
      : marketRows
          .filter((r) => r.homes >= MIN_HOMES_FOR_SHARE && r.share != null)
          .sort((a, b) => b.share - a.share)
          .slice(0, 10)
  );

  const trendMonth = (label) => apDate(label);
  const signedPct = (v) =>
    v == null
      ? '–'
      : v > 0
        ? `+${v.toFixed(1)}%`
        : v < 0
          ? `−${(-v).toFixed(1)}%`
          : '0%';
</script>

<svelte:window onclick={() => (pinned = null)} />

<div class="container">
  <div class="article-kicker">Housing</div>
  <ArticleHeader
    headline="Brand new, and cheaper: Where the biggest homebuilders undercut the resale market"
    byline="Emma Ferrara"
    pubDate="Dec. 9, 2026"
  />

  <div class="share-bar">
    <a
      href={`https://bsky.app/intent/compose?text=${encodeURIComponent(`${SHARE_TEXT} ${SHARE_URL}`)}`}
      class="share-link">Bluesky</a
    >
    <a
      href={`https://www.facebook.com/sharer/sharer.php?u=${SHARE_URL}`}
      class="share-link">Facebook</a
    >
    <a
      href={`https://www.linkedin.com/sharing/share-offsite/?url=${SHARE_URL}`}
      class="share-link">LinkedIn</a
    >
    <a
      href={`mailto:?subject=${encodeURIComponent(SHARE_TEXT)}&body=${SHARE_URL}`}
      class="share-link">Email</a
    >
  </div>

  <div class="story-text">
    <ArticleBody>
      <p>
        William Zhang is a real estate agent in Austin, Texas. He estimates
        about two-thirds of his clients buy newly constructed homes.
      </p>
      <p>
        The turn-key properties Zhang’s clients are buying are in the suburbs
        and often have multi-year warranties, granite countertops and mortgage
        rates that sit around 1.5 percentage points below the national average.
      </p>
      <p>
        “One of my clients has been looking for a while, shopping between new
        construction homes and older homes,” said Zhang, noting that the
        existing homes are often in more desirable locations. “But at the end of
        the day, he really cares about the monthly payment, and he cares about
        the quality of the home. So that's why he decided new construction homes
        are just better for him.”
      </p>
      <p>
        Zhang's customers don't have to be rich to afford them, they're just
        lucky to live in the right place.
      </p>
      <p>
        National builders are mostly present in the South and they're the
        companies driving the mass construction of new homes in the South. D.R.
        Horton, the country's largest home builder, and its competitor, Lennar,
        focus on first-time homebuyers. They're both present in Williamson
        County, where Zhang sells homes.
      </p>
    </ArticleBody>
  </div>

  {#if regionShares.length}
    <section id="regions" class="regions-section">
      <h2 class="section-headline">
        The national builders are concentrated in the South
      </h2>
      <div class="filter-bar">
        <span class="filter-label">Show:</span>
        {#each SHARE_VIEWS as view (view.key)}
          <button
            class="filter-btn"
            class:active={shareView === view.key}
            aria-pressed={shareView === view.key}
            onclick={() => (shareView = view.key)}>{view.label}</button
          >
        {/each}
      </div>
      <BarChart
        subtitle="Share of builder homes for sale in each region"
        rows={shareRows}
        series={shareSeries}
        format={(v) => `${Math.round(v)}%`}
        source="Source: D.R. Horton, Lennar and Toll Brothers websites."
      />
    </section>
  {/if}

  <div class="story-text">
    <ArticleBody>
      <p>
        These builders function in a way that keeps the housing market working.
        When there's demand, they build and increase supply. As a result prices
        go down.
      </p>
      <p>
        But there are at least two serious problems. These builders are absent
        from most markets in the North, where inventory is scarce and prices are
        surging. In sunbelt states, on the other hand, new home inventory is so
        plentiful that homeowners who want to sell are struggling to compete
        with new construction – which means home ownership may no longer be such
        a compelling investment.
      </p>
    </ArticleBody>
  </div>

  {#if trendSeries.length}
    <div class="trend-chart">
      <LineChart
        title="Resale prices are falling where the big builders are busiest"
        subtitle="Change in existing homes' asking price per square foot from a year earlier. Counties are grouped by how many D.R. Horton and Lennar homes are for sale per 1,000 residents: none, some or the most."
        labels={trend.months}
        series={trendSeries}
        reference={{ value: 0, label: 'No change' }}
        format={signedPct}
        formatTick={(t) => (t > 0 ? `+${t}%` : t < 0 ? `−${-t}%` : '0%')}
        formatLabel={trendMonth}
        source="Source: Realtor.com county inventory; builder websites. 'Most' is the top third of counties with D.R. Horton or Lennar homes. Each line is the median county's change."
      />
    </div>
  {/if}

  <div class="story-text">
    <ArticleBody>
      <p>
        The ROAD to Housing Act passed this summer and was intended to tackle
        the housing shortage and lower real estate prices. The Build Now
        provision is a key aspect of that legislation that aims to take 10% of
        federal grant money away from some towns.
      </p>
      <p>
        Towns are at risk if they are below the median of towns when comparing
        their growth in housing units from the past five years to the five years
        prior. The basic idea is that housing unit growth should be accelerating
        over the second half of the decade and that cities in the bottom half of
        this growth could be penalized.
      </p>
      <p>
        There's no definitive way to know which cities are at risk, but using
        permitting data over the last decade reveals that areas without national
        builders are at higher risk of getting funding taken away.
      </p>
      {#if buildNowBy.All}
        <p>
          1,131 cities and urban counties currently receive Community
          Development Block Grant money and will be vulnerable when the
          provision goes into effect in 2029. 288 of those places would be at
          risk under the Build Now rule, when permitting data is substituted.
        </p>
        <p>
          Of the places across the U.S. where D.R. Horton or Lennar have no
          homes for sale, {buildNowBy.All.without}% are at risk, {pointsWord(
            buildNowBy.All.without - buildNowBy.All.with
          )} percentage points higher than where they do.
        </p>
      {/if}
    </ArticleBody>
  </div>

  {#if buildNowRows.length}
    <section id="build-now" class="map-section">
      <h2 class="section-headline">
        The ROAD to Housing Act could punish places without national builders
      </h2>
      <DotPlot
        subtitle="Share of cities and urban counties at risk of losing 10% of their Community Development Block Grant money under the act's Build Now rule"
        rows={buildNowRows}
        series={buildNowSeries}
        format={(v) => `${Math.round(v)}%`}
        countLabel="places"
        source="Source: HUD CDBG recipients, fiscal year 2024; Census Building Permits Survey; American Community Survey 2020–24; builder websites. With the 4% growth rule and the low-cost exemption applied; the vacancy, disaster and zoning exemptions are not."
      />
    </section>
  {/if}

  <div class="story-text">
    <ArticleBody>
      <p>
        Having national builders in the North could be advantageous to its
        housing markets, but stricter building regulations and climate are
        reasons often cited for holding these companies back from building. The
        ROAD to Housing Act won't override municipal governments on their zoning
        regulations, but it does incentivize pro building zoning.
      </p>
      <p>
        Other elements that draw national builders, however, could be less easy
        to change.
      </p>
      <p>
        Of the 20 states with the most national builder homes per residents, 15
        of them pay their construction workers below the median of all states
        for the occupation.
      </p>
      <p>
        Construction workers in the South earn a median of $47,543 a year, the
        lowest of any region. Myrtle Beach is one of Horton's biggest markets
        and is also in the bottom 4% of construction workers’ earnings --
        workers take home a median of $40,759 a year.
      </p>
    </ArticleBody>
  </div>

  {#if states.features.length && states.features[0].properties.h !== undefined}
    <section id="states" class="map-section">
      <h2 class="section-headline">
        Builders often build where construction labor is cheapest
      </h2>

      <div class="filter-bar">
        <span class="filter-label">Show:</span>
        {#each STATE_VIEWS as view (view.key)}
          <button
            class="filter-btn"
            class:active={stateView === view.key}
            aria-pressed={stateView === view.key}
            onclick={() => (stateView = view.key)}>{view.label}</button
          >
        {/each}
      </div>

      <Legend
        title={stateViewInfo.title}
        mode="categorical"
        items={stateViewInfo.bins.map((bin) => ({
          color: bin.color,
          label: bin.label,
        }))}
      />

      <div
        class="map-wrapper"
        bind:clientWidth={stateMapWidth}
        bind:clientHeight={stateMapHeight}
      >
        <Map
          longitude={-96}
          latitude={37.5}
          zoom={3.3}
          aspectRatio="16 / 10"
          theme="positron"
          fitBounds={[
            [-124.8, 24.4],
            [-66.9, 49.4],
          ]}
          credit="OpenFreeMap / OpenStreetMap contributors · Census Bureau · Builder websites"
          lockToFit
          maxBounds={[
            [-179, 10],
            [-40, 74],
          ]}
        >
          <MapLayer
            id="state-fill"
            type="fill"
            data={states}
            paint={{ 'fill-color': stateFill, 'fill-opacity': 0.9 }}
            onMousemove={handleStateMousemove}
            onMouseleave={() => (hoveredState = null)}
            onClick={(feature) => (hoveredState = feature.properties)}
          />
          <MapLayer
            id="state-fill-lines"
            type="line"
            data={states}
            paint={{ 'line-color': '#ffffff', 'line-width': 1 }}
          />
        </Map>

        {#if hoveredState}
          <div
            class="tooltip"
            style:left="{Math.max(
              0,
              Math.min(stateTipX + 12, stateMapWidth - 312)
            )}px"
            style:top="{stateTipY > stateMapHeight / 2
              ? stateTipY + 10
              : stateTipY - 10}px"
            style:transform={stateTipY > stateMapHeight / 2
              ? 'translateY(-100%)'
              : null}
          >
            <p class="tt-title">{hoveredState.nm}</p>
            <dl class="tt-list">
              <dt>National builder homes for sale:</dt>
              <dd>{count(hoveredState.n)}</dd>
              <dt>Per 100,000 residents:</dt>
              <dd>{hoveredState.h?.toFixed(1)}</dd>
              <dt>Construction workers' pay:</dt>
              <dd>{dollars(hoveredState.p)}</dd>
            </dl>
          </div>
        {/if}
      </div>
      <p class="map-note">
        {#if meta}Builder homes as of {apDate(meta.scraped)}.{/if}
        Source: D.R. Horton, Lennar and Toll Brothers websites; Census Bureau population
        estimates; American Community Survey 2020–24 (median earnings of full-time
        construction and extraction workers).
      </p>
    </section>
  {/if}

  <section id="map" class="map-section">
    <h2 class="section-headline">Are national builders in your county?</h2>

    <Legend
      title="Homes for sale from national builders per 1,000 residents"
      mode="continuous"
      stops={PER_1000_STOPS}
      ticks={[
        { value: 0, label: '0' },
        { value: 0.25, label: '0.25' },
        { value: 0.5, label: '0.5 or more' },
      ]}
    />

    <div class="filter-bar">
      <span class="filter-label">Show:</span>
      {#each MAP_VIEWS as view (view.key)}
        <button
          class="filter-btn"
          class:active={mapView === view.key}
          aria-pressed={mapView === view.key}
          onclick={() => {
            mapView = view.key;
            pinned = null;
          }}
        >
          {view.label}
        </button>
      {/each}
    </div>

    <div class="stats-box">
      <div class="stat">
        <span class="stat-value"
          >{mapStats.cheaper == null ? '–' : `${mapStats.cheaper}%`}</span
        >
        <span class="stat-label"
          >of homes cheaper per sq ft than existing homes</span
        >
      </div>
      <div class="stat-divider"></div>
      <div class="stat">
        <span class="stat-value">{count(mapStats.homes)}</span>
        <span class="stat-label">homes for sale</span>
      </div>
      <div class="stat-divider"></div>
      <div class="stat">
        <span class="stat-value">{count(mapStats.shown)}</span>
        <span class="stat-label">counties</span>
      </div>
    </div>

    <div
      class="map-wrapper"
      bind:clientWidth={mapWidth}
      bind:clientHeight={mapHeight}
    >
      <Map
        longitude={-96}
        latitude={37.5}
        zoom={3.3}
        aspectRatio="16 / 10"
        theme="positron"
        fitBounds={[
          [-124.8, 24.4],
          [-66.9, 49.4],
        ]}
        credit="OpenFreeMap / OpenStreetMap contributors · Census Bureau · Builder websites · Realtor.com"
        {focusBounds}
        lockToFit
        maxBounds={[
          [-179, 10],
          [-40, 74],
        ]}
      >
        <MapLayer
          id="counties"
          type="fill"
          data={countyMap}
          paint={{
            'fill-color': countyFill,
            'fill-opacity': [
              'interpolate',
              ['linear'],
              ['zoom'],
              5,
              0.9,
              8,
              0.55,
            ],
          }}
          filter={viewFilter}
          onMousemove={handleMousemove}
          onMouseleave={handleMouseleave}
          onClick={handleClick}
        />
        <MapLayer
          id="county-lines"
          type="line"
          data={countyMap}
          paint={{ 'line-color': '#ffffff', 'line-width': 0.5 }}
          filter={viewFilter}
        />
        <MapLayer
          id="state-lines"
          type="line"
          data={states}
          paint={{
            'line-color': '#4a4a4a',
            'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.6, 8, 1.4],
          }}
        />
        <MapLayer
          id="county-highlight"
          type="line"
          data={highlight}
          paint={{ 'line-color': '#111111', 'line-width': 2.5 }}
        />
      </Map>

      {#if shownCounty}
        <div
          class="tooltip"
          class:is-pinned={pinned}
          style:left="{Math.max(0, Math.min(shownX + 12, mapWidth - 312))}px"
          style:top="{shownY > mapHeight / 2 ? shownY + 10 : shownY - 10}px"
          style:transform={shownY > mapHeight / 2 ? 'translateY(-100%)' : null}
          role="dialog"
          tabindex="-1"
          onclick={(e) => e.stopPropagation()}
          onkeydown={(e) => e.key === 'Escape' && (pinned = null)}
        >
          {#if pinned}
            <button
              class="tooltip-close"
              onclick={() => (pinned = null)}
              aria-label="Close">✕</button
            >
          {/if}
          <p class="tt-title">{shownCounty.nm}</p>
          <dl class="tt-list">
            <dt>Number of {tipBuilderName} homes on the market:</dt>
            <dd>{count(shownCounty[`n_${mapView}`])}</dd>
            <dt>Per 1,000 residents:</dt>
            <dd>
              {((shownCounty[`n_${mapView}`] / shownCounty.pop) * 1000).toFixed(
                2
              )}
            </dd>
            <dt class="tt-group">Price per square foot:</dt>
            <dd class="tt-group"></dd>
            <dt class="tt-indent">Existing homes:</dt>
            <dd>{dollars(shownCounty.ep)}</dd>
            <dt class="tt-indent">
              {tipBuilderName === 'national builder'
                ? 'National builder'
                : tipBuilderName} homes:
            </dt>
            <dd>{dollars(shownCounty[`pp_${mapView}`])}</dd>
          </dl>
          {#if pinned}
            <button class="tt-link" onclick={() => openCounty(shownCounty.f)}
              >County details ↓</button
            >
          {/if}
        </div>
      {/if}
    </div>
    <p class="map-note">
      {#if meta}Builder homes as of {apDate(meta.scraped)}; existing homes, {apDate(
          meta.realtor_month
        )}.{/if}
    </p>

    <div class="map-search">
      <label class="search-label" for="county-search">Find a county</label>
      <div class="search-box">
        <svg class="search-icon" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <line x1="12.6" y1="12.6" x2="17" y2="17" />
        </svg>
        <input
          id="county-search"
          class="search-input"
          type="text"
          placeholder="Type any county name, e.g. Travis or Maricopa"
          autocomplete="off"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="county-results"
          aria-activedescendant={activeIndex >= 0
            ? `county-option-${results[activeIndex]?.f}`
            : undefined}
          bind:value={query}
          oninput={() => {
            selected = null;
            activeIndex = -1;
          }}
          onkeydown={handleSearchKeydown}
        />
        {#if query}
          <button
            class="search-clear"
            onclick={clearCounty}
            aria-label="Clear the search">✕</button
          >
        {/if}
        {#if results.length}
          <ul id="county-results" class="search-results" role="listbox">
            {#each results as county, i (county.f)}
              <li
                id="county-option-{county.f}"
                role="option"
                aria-selected={i === activeIndex}
              >
                <button
                  class="search-result"
                  class:active={i === activeIndex}
                  tabindex="-1"
                  onmouseenter={() => (activeIndex = i)}
                  onclick={() => openCounty(county.f, 'map')}
                >
                  <span class="result-name">{county.name}</span>
                  <span class="result-meta"
                    >{builderHomes(county)
                      ? `${count(builderHomes(county))} builder homes`
                      : 'No builder homes'}</span
                  >
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </div>

    {#if selected}
      <div id="county-panel" class="county-panel">
        <button class="panel-close" onclick={clearCounty}
          >✕ Back to all counties</button
        >
        <CountyCard county={selected} />
      </div>
    {/if}
  </section>

  <div class="chart-block">
    <BarChart
      title="In the South and West, buying a new home is often cheaper"
      subtitle="Difference in the typical asking price per square foot"
      rows={regionRows}
      series={builderSeries}
      format={(v) => (v > 0 ? `+${v}%` : v < 0 ? `−${-v}%` : '0%')}
      leftNote="New homes cheaper"
      rightNote="New homes pricier"
      source="Source: D.R. Horton and Lennar websites; Realtor.com county inventory. Medians of each home's price per sq ft vs. its county's existing homes."
    />
  </div>

  <section id="top-markets" class="markets-section">
    <h2 class="section-headline">
      The markets with the most national builder activity
    </h2>
    <div class="filter-bar">
      <span class="filter-label">Rank by:</span>
      {#each RANKINGS as r (r.key)}
        <button
          class="filter-btn"
          class:active={ranking === r.key}
          aria-pressed={ranking === r.key}
          onclick={() => (ranking = r.key)}>{r.label}</button
        >
      {/each}
    </div>
    <div class="markets-scroll">
      <table class="markets-table">
        <thead>
          <tr>
            <th scope="col" class="rank">#</th>
            <th scope="col" class="county-col">County</th>
            <th scope="col" class="region-col">Region</th>
            <th scope="col" class="num">Builder homes for sale</th>
            <th scope="col" class="num">Share of all homes for sale</th>
            <th scope="col" class="compare-col">
              New vs. existing homes, per sq ft
            </th>
          </tr>
        </thead>
        <tbody>
          {#each topMarkets as row, i (row.f)}
            <tr>
              <td class="rank">{i + 1}</td>
              <th scope="row" class="county-col">
                <button
                  class="county-link"
                  onclick={() => openCounty(row.f, 'map')}>{row.name}</button
                >
                <span class="county-region">{row.region}</span>
              </th>
              <td class="region-col">{row.region}</td>
              <td class="num">{count(row.homes)}</td>
              <td class="num"
                >{row.share == null ? '–' : `${row.share.toFixed(1)}%`}</td
              >
              <td class="compare-col">
                <span class="dot" style:background={ratioColor(row.ratio)}
                ></span>
                {ratioWords(row.ratio)}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="map-note">
      Click a county to see it on the map.
      {#if ranking === 'share'}Counties with at least {MIN_HOMES_FOR_SHARE} D.R. Horton
        and Lennar homes for sale.{/if}
      Source: builder websites; Realtor.com county inventory.
    </p>
  </section>
</div>

<style lang="scss">
  @use '$lib/styles' as *;

  .container {
    max-width: var(--max-width);
    margin: 0 auto;
    padding: 0 var(--spacing-sm);
  }

  .article-kicker {
    font-family: var(--font-sans);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-bold);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #3370b8;
    margin: var(--spacing-md) 0 var(--spacing-xs);
  }

  .share-bar {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm);
    padding: var(--spacing-xs) 0 14px;
    border-bottom: var(--border-width-thin) solid var(--color-border);
    margin-bottom: var(--spacing-md);
  }

  .share-link {
    font-family: var(--font-sans);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--color-medium-gray);
    text-decoration: none;

    &:hover {
      color: var(--color-dark);
    }
  }

  /* The story's writing: a larger serif font, so it reads as the article
     and not as part of the charts (which use the sans-serif font) */
  .story-text {
    max-width: 680px;
    margin: var(--spacing-xl) 0;
  }

  .story-text :global(.article-body) {
    font-family: var(--font-serif);
    font-size: var(--font-size-lg);
    line-height: 1.65;
    color: #222;
  }

  @include tablet {
    .story-text :global(.article-body) {
      font-size: var(--font-size-xl);
    }
  }

  .trend-chart {
    margin-top: var(--spacing-xl);
  }

  .regions-section {
    margin-top: var(--spacing-xl);
    padding-top: var(--spacing-md);
    border-top: 2px solid #258f6e;
  }

  .chart-block {
    margin: var(--spacing-xl) 0 var(--spacing-md);
  }

  .map-section {
    margin-top: var(--spacing-xl);
    padding-top: var(--spacing-md);
    border-top: 2px solid #258f6e;
  }

  .section-headline {
    font-family: var(--font-sans);
    font-size: 22px;
    font-weight: var(--font-weight-bold);
    color: #111;
    line-height: var(--leading-heading);
    margin: 0 0 var(--spacing-xs);
  }

  .filter-bar {
    display: flex;
    align-items: center;
    gap: var(--spacing-xs);
    flex-wrap: wrap;
    margin: var(--spacing-xs) 0;
  }

  .filter-label {
    font-family: var(--font-sans);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #555;
  }

  .filter-btn {
    font-family: var(--font-sans);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 5px 14px;
    border: 1.5px solid #bbb;
    border-radius: 20px;
    background: var(--color-white);
    color: #444;
    cursor: pointer;
    transition:
      background 0.15s,
      color 0.15s,
      border-color 0.15s;

    &:hover {
      border-color: #258f6e;
      color: #258f6e;
    }

    &.active {
      background: #258f6e;
      color: var(--color-white);
      border-color: #258f6e;
    }
  }

  .stats-box {
    display: flex;
    align-items: center;
    gap: 20px;
    background: var(--color-light-gray);
    border: 1.5px solid #ddd;
    border-radius: 6px;
    padding: 12px 20px;
    margin-bottom: 12px;
  }

  .stat {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 2px;
  }

  .stat-value {
    font-family: var(--font-sans);
    font-size: 22px;
    font-weight: var(--font-weight-bold);
    color: #111;
    line-height: 1;
  }

  .stat-label {
    font-family: var(--font-sans);
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--color-medium-gray);
  }

  .stat-divider {
    width: 1px;
    height: 36px;
    background: #ddd;
    flex-shrink: 0;
  }

  .map-wrapper {
    position: relative;
  }

  .tooltip {
    position: absolute;
    z-index: 10;
    width: 300px;
    max-width: calc(100% - 24px);
    background: var(--color-white);
    border: var(--border-width-thin) solid #ccc;
    border-radius: 6px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15);
    padding: 10px 12px;
    font-family: var(--font-sans);
    font-size: 13px;
    line-height: 1.5;
    color: #222;
    pointer-events: none;

    &.is-pinned {
      pointer-events: auto;
      padding-right: 28px;
    }
  }

  .tooltip-close {
    position: absolute;
    top: 6px;
    right: 8px;
    border: none;
    background: none;
    cursor: pointer;
    color: #888;
    font-size: 13px;
  }

  .tt-title {
    margin: 0 0 6px;
    padding-bottom: 6px;
    border-bottom: var(--border-width-thin) solid #e2e2e2;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 16px;
    font-weight: var(--font-weight-bold);
    line-height: 1.25;
  }

  .tt-list {
    display: grid;
    grid-template-columns: 1fr auto;
    column-gap: 12px;
    row-gap: 3px;
    margin: 0;
    font-size: 14px;

    dt {
      color: var(--color-text);
    }

    dd {
      margin: 0;
      text-align: right;
      font-weight: var(--font-weight-bold);
      font-variant-numeric: tabular-nums;
    }

    .tt-group {
      margin-top: 4px;
    }

    .tt-indent {
      padding-left: 12px;
    }
  }

  .tt-link {
    display: block;
    margin-top: 8px;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
    font: inherit;
    font-weight: var(--font-weight-bold);
    color: var(--color-accent);
  }

  .map-note {
    font-family: var(--font-sans);
    font-size: var(--font-size-sm);
    line-height: var(--leading-caption);
    color: var(--color-medium-gray);
    margin: var(--spacing-xs) 0 0;
  }

  .markets-section {
    margin-top: var(--spacing-xl);
  }

  .markets-scroll {
    overflow-x: auto;
    margin-top: var(--spacing-xs);
  }

  .markets-table {
    width: 100%;
    border-collapse: collapse;
    font-family: var(--font-sans);
    font-size: 14px;
    font-variant-numeric: tabular-nums;

    th,
    td {
      padding: 12px 14px;
      border-bottom: var(--border-width-thin) solid #e2e2e2;
      text-align: left;
      vertical-align: middle;
    }

    th:first-child,
    td:first-child {
      padding-left: 0;
    }

    th:last-child,
    td:last-child {
      padding-right: 0;
    }

    thead th {
      padding-top: 0;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      color: var(--color-medium-gray);
      line-height: 1.3;
      vertical-align: bottom;
      border-bottom: 2px solid #ccc;
    }

    tbody th {
      font-weight: var(--font-weight-bold);
    }

    .num {
      text-align: right;
    }

    .rank {
      width: 1.5em;
      color: var(--color-medium-gray);
    }

    .county-col {
      min-width: 11em;
    }

    td.compare-col {
      white-space: nowrap;
    }

    .county-region {
      display: none;
    }
  }

  .county-link {
    padding: 0;
    border: none;
    background: none;
    font: inherit;
    font-weight: var(--font-weight-bold);
    color: var(--color-dark);
    text-align: left;
    cursor: pointer;
    text-decoration: underline;
    text-decoration-color: #ccc;
    text-underline-offset: 3px;

    &:hover {
      text-decoration-color: currentColor;
    }
  }

  .dot {
    display: inline-block;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    margin-right: 3px;
  }

  .map-search {
    margin: var(--spacing-sm) 0 var(--spacing-xs);
    max-width: 560px;
  }

  .search-label {
    display: block;
    margin-bottom: 6px;
    font-family: var(--font-sans);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-bold);
    text-transform: uppercase;
    letter-spacing: var(--letter-spacing-wider);
    color: var(--color-medium-gray);
  }

  .search-box {
    position: relative;
  }

  .search-icon {
    position: absolute;
    top: 50%;
    left: 14px;
    width: 18px;
    height: 18px;
    transform: translateY(-50%);
    fill: none;
    stroke: #777;
    stroke-width: 2;
    stroke-linecap: round;
    pointer-events: none;
  }

  .search-input {
    width: 100%;
    box-sizing: border-box;
    height: 48px;
    padding: 0 44px;
    font-family: var(--font-sans);
    font-size: 16px;
    color: #222;
    background: var(--color-white);
    border: 1.5px solid #cfcfcf;
    border-radius: 24px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    outline: none;
    transition:
      border-color 0.15s,
      box-shadow 0.15s;

    &::placeholder {
      color: #999;
    }

    &:focus {
      border-color: #258f6e;
      box-shadow: 0 0 0 3px rgba(37, 143, 110, 0.18);
    }
  }

  .search-clear {
    position: absolute;
    top: 50%;
    right: 10px;
    width: 28px;
    height: 28px;
    transform: translateY(-50%);
    border: none;
    border-radius: 50%;
    background: #eee;
    cursor: pointer;
    color: #555;
    font-size: 12px;

    &:hover {
      background: #ddd;
    }
  }

  .search-results {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    right: 0;
    z-index: 20;
    list-style: none;
    margin: 0;
    padding: 6px 0;
    background: var(--color-white);
    border: var(--border-width-thin) solid #ddd;
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  }

  .search-result {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    width: 100%;
    padding: 9px 16px;
    border: none;
    background: none;
    cursor: pointer;
    font-family: var(--font-sans);
    text-align: left;

    &.active {
      background: #eef6f2;
    }
  }

  .result-name {
    font-size: 15px;
    color: #111;
  }

  .result-meta {
    flex-shrink: 0;
    font-size: var(--font-size-xs);
    color: var(--color-medium-gray);
  }

  .county-panel {
    margin-top: var(--spacing-sm);
  }

  .panel-close {
    margin-bottom: var(--spacing-xs);
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
    font-family: var(--font-sans);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-bold);
    color: var(--color-accent);
  }

  @include mobile {
    .markets-table {
      font-size: 13px;

      th,
      td {
        padding: 10px 8px;
      }

      .rank {
        display: none;
      }

      .county-col {
        min-width: 8em;
        padding-left: 0;
      }

      .region-col {
        display: none;
      }

      .county-region {
        display: block;
        margin-top: 2px;
        font-weight: var(--font-weight-normal);
        color: var(--color-medium-gray);
      }

      td.compare-col {
        white-space: normal;
      }
    }

    .stats-box {
      gap: 10px;
      padding: 10px;
    }

    .stat-value {
      font-size: 18px;
    }
  }
</style>
