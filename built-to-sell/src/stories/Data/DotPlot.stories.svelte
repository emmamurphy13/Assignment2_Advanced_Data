<!--
  DotPlot.stories.svelte

  Stories for the DotPlot component.
  DotPlot compares two groups row by row: one dot per group on a shared
  scale, joined by a line so the gap stands out.

  Props:
  - title, subtitle, source: text around the chart (strings)
  - rows: [{ label, values: { [seriesKey]: number }, counts?, emphasis? }]
  - series: [{ key, name, color }] — a legend appears when there are 2 or more
  - format: function that turns a value into its label
  - max, tickStep: optional scale top and tick spacing
  - countLabel: word for the counts shown in the tooltip
-->
<script module>
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import DotPlot from '$lib/components/Data/DotPlot.svelte';

  const series = [
    {
      key: 'with',
      name: 'With D.R. Horton or Lennar homes for sale',
      color: '#258f6e',
    },
    { key: 'without', name: 'Without them', color: '#9a9a9a' },
  ];
  const rows = [
    { label: 'U.S.', values: { with: 20, without: 28 }, emphasis: true },
    {
      label: 'West',
      values: { with: 31, without: 49 },
      counts: { with: 119, without: 197 },
    },
    {
      label: 'Northeast',
      values: { with: 21, without: 32 },
      counts: { with: 29, without: 201 },
    },
    {
      label: 'South',
      values: { with: 16, without: 21 },
      counts: { with: 191, without: 168 },
    },
    {
      label: 'Midwest',
      values: { with: 9, without: 8 },
      counts: { with: 44, without: 182 },
    },
  ];

  const { Story } = defineMeta({
    title: 'Data/DotPlot',
    component: DotPlot,
    tags: ['autodocs'],
    argTypes: {
      title: { control: 'text' },
      subtitle: { control: 'text' },
      rows: { control: 'object' },
      series: { control: 'object' },
      max: { control: 'number' },
      tickStep: { control: 'number' },
      countLabel: { control: 'text' },
      source: { control: 'text' },
    },
  });
</script>

<!-- Default: two groups, a national row first, counts in the tooltip -->
<Story
  name="Default"
  args={{
    title: 'Share of cities and urban counties at risk of losing CDBG money',
    rows,
    series,
    format: (v) => `${v}%`,
    countLabel: 'places',
    source: 'Source: HUD; Census Bureau; builder websites',
  }}
/>
