import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import BigNumber from '$lib/components/Data/BigNumber.svelte';
import CountyCard from '$lib/components/Data/CountyCard.svelte';
import BarChart from '$lib/components/Data/BarChart.svelte';
import DotPlot from '$lib/components/Data/DotPlot.svelte';
import LineChart from '$lib/components/Data/LineChart.svelte';

describe('BigNumber', () => {
  it('renders the number and label', () => {
    render(BigNumber, { props: { number: '42%', label: 'Approval Rating' } });
    expect(screen.getByText('42%')).toBeTruthy();
    expect(screen.getByText('Approval Rating')).toBeTruthy();
  });

  it('renders a footnote when provided', () => {
    render(BigNumber, {
      props: {
        number: '$1.2M',
        label: 'Total Budget',
        footnote: 'As of 2024',
      },
    });
    expect(screen.getByText('As of 2024')).toBeTruthy();
  });

  it('does not render a footnote when omitted', () => {
    const { container } = render(BigNumber, {
      props: { number: '100', label: 'Count' },
    });
    expect(container.querySelector('.footnote')).toBeNull();
  });
});

const sampleCounty = {
  f: 48491,
  name: 'Williamson County, Texas',
  region: 'South',
  b: {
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

describe('CountyCard', () => {
  it('renders the county name and each builder', () => {
    render(CountyCard, { props: { county: sampleCounty } });
    expect(screen.getByText('Williamson County, Texas')).toBeTruthy();
    expect(screen.getByText('Lennar')).toBeTruthy();
    expect(screen.getByText('Toll Brothers')).toBeTruthy();
  });

  it('describes each builder against existing homes', () => {
    render(CountyCard, { props: { county: sampleCounty } });
    expect(screen.getByText(/21% cheaper/)).toBeTruthy();
    expect(screen.getByText(/33% pricier/)).toBeTruthy();
  });

  it('shows the resale market figures', () => {
    render(CountyCard, { props: { county: sampleCounty } });
    expect(screen.getByText('Typical days on the market')).toBeTruthy();
    expect(screen.getByText('+31%')).toBeTruthy();
  });

  it('warns when Realtor.com flags the county', () => {
    const { container } = render(CountyCard, {
      props: {
        county: { ...sampleCounty, rs: { ...sampleCounty.rs, flag: 1 } },
      },
    });
    expect(container.querySelector('.card-warning')).not.toBeNull();
  });

  it('leaves out the existing-home price and the asking-price changes', () => {
    render(CountyCard, { props: { county: sampleCounty } });
    expect(screen.queryByText(/Existing homes for sale here/)).toBeNull();
    expect(screen.queryByText(/highest month since 2022/)).toBeNull();
    expect(screen.queryByText(/change over the past year/)).toBeNull();
  });

  it('says so when there are no resale figures', () => {
    render(CountyCard, { props: { county: { ...sampleCounty, rs: null } } });
    expect(screen.getByText(/no resale figures/)).toBeTruthy();
  });

  it('says so when no builder has homes for sale', () => {
    const { container } = render(CountyCard, {
      props: { county: { ...sampleCounty, b: {}, share: 0 } },
    });
    expect(screen.getByText(/have no homes for sale here/)).toBeTruthy();
    expect(container.querySelector('.builder-table')).toBeNull();
  });

  it('renders nothing without a county', () => {
    const { container } = render(CountyCard, { props: { county: null } });
    expect(container.querySelector('.county-card')).toBeNull();
  });
});

describe('BarChart', () => {
  const series = [
    { key: 'a', name: 'Series A', color: '#257de0' },
    { key: 'b', name: 'Series B', color: '#f47230' },
  ];
  const rows = [
    { label: 'South', values: { a: -8, b: -15 } },
    { label: 'Midwest', values: { a: 1, b: 3 } },
  ];

  it('renders the title, row labels and value labels', () => {
    render(BarChart, {
      props: { title: 'Gap by region', rows, series, format: (v) => `${v}%` },
    });
    expect(screen.getByText('Gap by region')).toBeTruthy();
    expect(screen.getByText('South')).toBeTruthy();
    expect(screen.getByText('-15%')).toBeTruthy();
  });

  it('shows a legend for two or more series', () => {
    render(BarChart, { props: { rows, series } });
    expect(screen.getByText('Series A')).toBeTruthy();
    expect(screen.getByText('Series B')).toBeTruthy();
  });

  it('hides the legend for one series', () => {
    const { container } = render(BarChart, {
      props: { rows, series: [series[0]] },
    });
    expect(container.querySelector('.chart-legend')).toBeNull();
  });
});

describe('DotPlot', () => {
  const series = [
    { key: 'a', name: 'Group A', color: '#258f6e' },
    { key: 'b', name: 'Group B', color: '#9a9a9a' },
  ];
  const rows = [
    { label: 'U.S.', values: { a: 20, b: 28 }, emphasis: true },
    { label: 'West', values: { a: 31, b: 49 } },
  ];

  it('renders the title, row labels and value labels', () => {
    render(DotPlot, {
      props: { title: 'At risk', rows, series, format: (v) => `${v}%` },
    });
    expect(screen.getByText('At risk')).toBeTruthy();
    expect(screen.getByText('West')).toBeTruthy();
    expect(screen.getByText('49%')).toBeTruthy();
  });

  it('draws one dot per value and one line per row', () => {
    const { container } = render(DotPlot, { props: { rows, series } });
    expect(container.querySelectorAll('circle.dot').length).toBe(4);
    expect(container.querySelectorAll('line.gap-line').length).toBe(2);
  });

  it('shows a legend for two series and hides it for one', () => {
    render(DotPlot, { props: { rows, series } });
    expect(screen.getByText('Group A')).toBeTruthy();
    const { container } = render(DotPlot, {
      props: { rows, series: [series[0]] },
    });
    expect(container.querySelector('.chart-legend')).toBeNull();
  });
});

describe('LineChart', () => {
  const labels = ['2019-12', '2020-01', '2020-02'];
  const series = [
    { name: 'The most', values: [100, 90, 104], color: '#0e3d7e' },
    { name: 'None', values: [100, 95, 88], color: '#9c9c9c' },
  ];

  it('renders the title and names each line', () => {
    render(LineChart, { props: { title: 'Listings', labels, series } });
    expect(screen.getByText('Listings')).toBeTruthy();
    expect(screen.getByText(/The most/)).toBeTruthy();
    expect(screen.getByText(/None/)).toBeTruthy();
  });

  it('draws one path per series', () => {
    const { container } = render(LineChart, { props: { labels, series } });
    expect(container.querySelectorAll('path').length).toBe(2);
  });

  it('labels the reference line', () => {
    render(LineChart, {
      props: { labels, series, reference: { value: 100, label: '2019 level' } },
    });
    expect(screen.getByText('2019 level')).toBeTruthy();
  });
});
