<!--
  LineChart.stories.svelte

  Stories for the LineChart component.
  LineChart draws lines over time, names each line at its right-hand end and
  shows every line's value for a month when you hover.

  Props:
  - title, subtitle, source: text around the chart (strings)
  - labels: x-axis labels, one per value (e.g. "2019-12")
  - series: [{ name, values, color }]
  - reference: optional { value, label } horizontal line (e.g. 100 for an index)
  - format / formatLabel: functions that turn values and labels into text
-->
<script module>
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import LineChart from '$lib/components/Data/LineChart.svelte';

  const labels = [];
  for (let y = 2019; y <= 2026; y++) {
    for (let m = 1; m <= 12; m++) {
      if ((y === 2019 && m < 12) || (y === 2026 && m > 11)) continue;
      labels.push(`${y}-${String(m).padStart(2, '0')}`);
    }
  }
  // A dip and recovery, like listings after the pandemic
  const curve = (end) =>
    labels.map((_, i) => {
      const t = i / (labels.length - 1);
      return (
        Math.round(
          (100 -
            65 * Math.sin(Math.PI * Math.min(t * 1.6, 1)) +
            (end - 100) * t) *
            10
        ) / 10
      );
    });

  const { Story } = defineMeta({
    title: 'Data/LineChart',
    component: LineChart,
    tags: ['autodocs'],
    argTypes: {
      title: { control: 'text' },
      subtitle: { control: 'text' },
      labels: { control: 'object' },
      series: { control: 'object' },
      reference: { control: 'object' },
      source: { control: 'text' },
    },
  });
</script>

<!-- Default: three groups indexed to 2019 -->
<Story
  name="Default"
  args={{
    title: 'Existing homes for sale, compared with 2019',
    subtitle: '12-month average of active listings; 2019 = 100 (sample data)',
    labels,
    series: [
      { name: 'No builder homes', values: curve(85), color: '#9c9c9c' },
      { name: 'Some', values: curve(106), color: '#84b9f3' },
      { name: 'The most', values: curve(103), color: '#0e3d7e' },
    ],
    reference: { value: 100, label: '2019 level' },
    format: (v) => v.toFixed(0),
    source: 'Source: sample data',
  }}
/>

<!-- One Line: no reference line -->
<Story
  name="One Line"
  args={{
    title: 'One series',
    labels,
    series: [{ name: 'All counties', values: curve(95), color: '#257de0' }],
  }}
/>
