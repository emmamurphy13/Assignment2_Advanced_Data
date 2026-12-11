<!--
  BarChart.stories.svelte

  Stories for the BarChart component.
  BarChart draws horizontal bars out from a zero line, so negative values
  (e.g. "% cheaper") extend left and positive values extend right.

  Props:
  - title, subtitle, source: text around the chart (strings)
  - rows: [{ label, values: { [seriesKey]: number } }]
  - series: [{ key, name, color }] — a legend appears when there are 2 or more
  - format: function that turns a value into its label
  - leftNote / rightNote: optional words under each side of the zero line
-->
<script module>
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import BarChart from '$lib/components/Data/BarChart.svelte';

  const series = [
    { key: 'drh', name: 'D.R. Horton', color: '#257de0' },
    { key: 'len', name: 'Lennar', color: '#f47230' },
  ];
  const rows = [
    { label: 'Northeast', values: { drh: 0, len: 12 } },
    { label: 'Midwest', values: { drh: 1, len: 3 } },
    { label: 'South', values: { drh: -8, len: -15 } },
    { label: 'West', values: { drh: -6, len: -10 } },
  ];
  const pct = (v) => (v > 0 ? `+${v}%` : v < 0 ? `−${-v}%` : '0%');

  const { Story } = defineMeta({
    title: 'Data/BarChart',
    component: BarChart,
    tags: ['autodocs'],
    argTypes: {
      title: { control: 'text' },
      subtitle: { control: 'text' },
      rows: { control: 'object' },
      series: { control: 'object' },
      leftNote: { control: 'text' },
      rightNote: { control: 'text' },
      source: { control: 'text' },
    },
  });
</script>

<!-- Default: two series, negative and positive values -->
<Story
  name="Default"
  args={{
    title: 'New homes vs. existing homes in the same county',
    subtitle: 'Difference in the typical asking price per square foot',
    rows,
    series,
    format: pct,
    leftNote: 'New homes cheaper',
    rightNote: 'New homes pricier',
    source: 'Source: builder websites; Realtor.com',
  }}
/>

<!-- One Series: no legend -->
<Story
  name="One Series"
  args={{ title: 'Lennar only', rows, series: [series[1]], format: pct }}
/>

<!-- Positive Only: all bars extend right -->
<Story
  name="Positive Only"
  args={{
    title: 'Homes for sale by region',
    rows: [
      { label: 'South', values: { drh: 10170 } },
      { label: 'West', values: { drh: 1537 } },
      { label: 'Midwest', values: { drh: 1535 } },
    ],
    series: [series[0]],
    format: (v) => v.toLocaleString('en-US'),
  }}
/>
