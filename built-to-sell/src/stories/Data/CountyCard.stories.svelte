<!--
  CountyCard.stories.svelte

  Stories for the CountyCard component.
  CountyCard shows one county's new-home prices from each builder next to its
  existing homes for sale, then how its resale market has changed.

  Props:
  - county: one record from static/data/counties.json (see the component's docs)
  - label: optional small heading above the county name (string)
-->
<script module>
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import CountyCard from '$lib/components/Data/CountyCard.svelte';

  const softening = {
    f: 48491,
    name: 'Williamson County, Texas',
    region: 'South',
    b: {
      drh: { n: 110, pp: 160, r: 0.84, ch: 88 },
      len: { n: 164, pp: 153, r: 0.79, ch: 97 },
      toll: { n: 52, pp: 257, r: 1.33, ch: 6 },
    },
    ep: 194,
    share: 7.5,
    rs: {
      ppsf_yoy: -5.9,
      ppsf_vs_peak: -26.2,
      listings_vs_2019: 31,
      cuts: 23,
      dom: 86,
      dom19: 62,
      listings: 3030,
      flag: 0,
    },
    c: [-97.7, 30.6],
  };

  const { Story } = defineMeta({
    title: 'Data/CountyCard',
    component: CountyCard,
    tags: ['autodocs'],
    argTypes: {
      county: {
        control: 'object',
        description: 'One county record from counties.json',
      },
      label: {
        control: 'text',
        description: 'Optional small heading above the county name',
      },
    },
  });
</script>

<!-- Default: a county with all three builders and a softening resale market -->
<Story name="Default" args={{ county: softening }} />

<!-- With Label: used for side-by-side comparisons in the story -->
<Story
  name="With Label"
  args={{ county: softening, label: "Builders' homes, a softening market" }}
/>

<!-- Flagged: Realtor.com warns the county's figures changed because of data-feed changes -->
<Story
  name="Flagged Data"
  args={{ county: { ...softening, rs: { ...softening.rs, flag: 1 } } }}
/>

<!-- No Resale Data: Realtor.com doesn't cover the county -->
<Story
  name="No Resale Data"
  args={{ county: { ...softening, rs: null, share: null } }}
/>

<!-- No Builder Homes: a county where none of the three builders has homes for sale -->
<Story
  name="No Builder Homes"
  args={{
    county: { ...softening, name: 'Lincoln County, Kansas', b: {}, share: 0 },
  }}
/>
