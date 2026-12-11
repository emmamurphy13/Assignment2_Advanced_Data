<!--
@component
CountyCard.svelte — One county's new-home prices next to its resale market

Shows, for one county: each builder's homes for sale and how their price per
square foot compares with existing homes for sale there, then how the
county's existing homes for sale have changed (Realtor.com).

The `county` prop is one record from static/data/counties.json:
{
  f: 48209, name: 'Hays County, Texas', region: 'South',
  b: { drh: { n: 40, pp: 160, r: 0.81, ch: 95 }, len: { ... } },   // n homes, pp $/sq ft, r new ÷ existing, ch % cheaper
  ep: 198,                                                          // existing homes' median $/sq ft
  share: 6.1,                                                       // D.R. Horton + Lennar % of homes for sale
  rs: { ppsf_yoy: -9.1, ppsf_vs_peak: -29.2, listings_vs_2019: 56, cuts: 20, dom: 93, dom19: 61, listings: 1200, flag: 0 },
  bb: [-98.3, 29.8, -97.7, 30.4]                                    // map box [west, south, east, north]
}

The card doesn't show `ep`, `share`, `rs.ppsf_yoy` or `rs.ppsf_vs_peak`
(they're used elsewhere on the page).

A county with no builder homes has an empty `b`; the card then says so in
place of the builder table.

USAGE EXAMPLE:
<CountyCard county={counties[0]} />
-->
<script>
  import {
    BUILDER_NAMES,
    ratioColor,
    ratioWords,
    dollars,
    count,
    signedPct,
  } from '$lib/format.js';

  let { county, label = '' } = $props();

  const builders = $derived(
    Object.entries(county?.b ?? {})
      .filter(([code]) => BUILDER_NAMES[code])
      .map(([code, stats]) => ({ code, name: BUILDER_NAMES[code], ...stats }))
  );
  const rs = $derived(county?.rs ?? null);
</script>

{#if county}
  <article class="county-card" aria-label={`${county.name} figures`}>
    {#if label}<p class="card-label">{label}</p>{/if}
    <h4 class="card-name">{county.name}</h4>
    {#if county.region}<p class="card-region">{county.region}</p>{/if}

    <h5 class="card-section">New homes for sale</h5>
    {#if builders.length === 0}
      <p class="card-note">
        D.R. Horton, Lennar and Toll Brothers have no homes for sale here.
      </p>
    {:else}
      <table class="builder-table">
        <thead>
          <tr>
            <th scope="col">Builder</th>
            <th scope="col" class="num">Homes</th>
            <th scope="col" class="num">Per sq ft</th>
            <th scope="col">Vs. existing homes</th>
          </tr>
        </thead>
        <tbody>
          {#each builders as b (b.code)}
            <tr>
              <th scope="row">{b.name}</th>
              <td class="num">{count(b.n)}</td>
              <td class="num">{dollars(b.pp)}</td>
              <td>
                <span
                  class="swatch"
                  style:background={ratioColor(b.r)}
                  aria-hidden="true"
                ></span>
                {ratioWords(b.r)}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}

    {#if rs}
      <h5 class="card-section">Existing homes for sale</h5>
      <dl class="resale-stats">
        <div>
          <dt>Number of homes for sale, change since 2019</dt>
          <dd>{signedPct(rs.listings_vs_2019)}</dd>
        </div>
        <div>
          <dt>Typical days on the market</dt>
          <dd>
            {count(rs.dom)} <span class="was">(2019: {count(rs.dom19)})</span>
          </dd>
        </div>
        <div>
          <dt>Share of listings with a price cut</dt>
          <dd>{rs.cuts == null ? '–' : `${Math.round(rs.cuts)}%`}</dd>
        </div>
      </dl>
      {#if rs.flag}
        <p class="card-warning">
          Realtor.com warns this county's figures changed a lot this month
          because of data-feed changes.
        </p>
      {/if}
    {:else}
      <p class="card-note">
        Realtor.com has no resale figures for this county.
      </p>
    {/if}
  </article>
{/if}

<style lang="scss">
  @use '$lib/styles' as *;

  .county-card {
    border: 1.5px solid var(--color-border);
    border-radius: 6px;
    padding: var(--spacing-sm);
    background: #fafafa;
    font-family: var(--font-sans);
    color: var(--color-text);
  }

  .card-label {
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-bold);
    text-transform: uppercase;
    letter-spacing: var(--letter-spacing-wider);
    color: var(--color-medium-gray);
    margin: 0 0 var(--spacing-xxs);
  }

  .card-name {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    color: var(--color-dark);
    margin: 0;
  }

  .card-region {
    font-size: var(--font-size-xs);
    color: var(--color-medium-gray);
    margin: 0 0 var(--spacing-xs);
  }

  .card-section {
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-bold);
    text-transform: uppercase;
    letter-spacing: var(--letter-spacing-wider);
    color: var(--color-medium-gray);
    margin: var(--spacing-sm) 0 var(--spacing-xxs);
  }

  .builder-table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--font-size-sm);

    th,
    td {
      text-align: left;
      padding: var(--spacing-xxs) var(--spacing-xs) var(--spacing-xxs) 0;
      border-bottom: var(--border-width-thin) solid var(--color-border);
      white-space: nowrap;
    }

    thead th {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-normal);
      color: var(--color-medium-gray);
    }

    tbody th {
      font-weight: var(--font-weight-bold);
    }

    .num {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
  }

  .swatch {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    margin-right: var(--spacing-xxs);
    vertical-align: baseline;
  }

  .card-note {
    font-size: var(--font-size-sm);
    line-height: var(--leading-caption);
    margin: var(--spacing-xs) 0 0;
  }

  .resale-stats {
    margin: 0;
    font-size: var(--font-size-sm);

    div {
      display: flex;
      justify-content: space-between;
      gap: var(--spacing-xs);
      padding: 3px 0;
      border-bottom: var(--border-width-thin) solid var(--color-border);
    }

    dt {
      color: var(--color-text);
    }

    dd {
      margin: 0;
      font-weight: var(--font-weight-bold);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
  }

  .was {
    font-weight: var(--font-weight-normal);
    color: var(--color-medium-gray);
  }

  .card-warning {
    font-size: var(--font-size-xs);
    color: var(--color-medium-gray);
    font-style: italic;
    margin: var(--spacing-xs) 0 0;
  }

  @include mobile {
    .builder-table th,
    .builder-table td {
      white-space: normal;
    }
  }
</style>
