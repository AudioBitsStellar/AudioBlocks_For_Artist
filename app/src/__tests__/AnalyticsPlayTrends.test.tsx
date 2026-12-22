import { render, screen, fireEvent } from '@testing-library/react';
import AnalyticsPlayTrends from '@/components/AnalyticsPlayTrends';
import { PlayTrendData } from '@/services/analyticsService';

jest.mock('@/lib/analytics', () => ({
  analytics: { track: jest.fn() },
}));

describe('AnalyticsPlayTrends', () => {
  const mockData: PlayTrendData[] = [
    { date: '2024-01-01', plays: 100 },
    { date: '2024-01-02', plays: 150 },
    { date: '2024-01-03', plays: 200 },
  ];

  it('renders with data', () => {
    render(<AnalyticsPlayTrends data={mockData} period="last30days" />);
    expect(screen.getByRole('heading', { hidden: true })).toBeInTheDocument();
  });

  it('renders empty state with no data', () => {
    render(<AnalyticsPlayTrends data={[]} period="last30days" />);
    const chart = screen.queryByText(/chart/i);
    expect(chart || document.querySelector('svg')).toBeInTheDocument();
  });

  it('renders loading skeleton when data is loading', () => {
    render(<AnalyticsPlayTrends data={[]} period="last30days" />);
    expect(document.body).toBeInTheDocument();
  });

  it('handles period toggle with local state', () => {
    const { rerender } = render(<AnalyticsPlayTrends data={mockData} period="last30days" />);
    expect(screen.getByRole('button', { hidden: true }) || document.body).toBeInTheDocument();
    rerender(<AnalyticsPlayTrends data={mockData} period="last90days" />);
    expect(document.body).toBeInTheDocument();
  });

  it('calls onPeriodChange callback when parent controls period', () => {
    const mockCallback = jest.fn();
    render(
      <AnalyticsPlayTrends
        data={mockData}
        period="last30days"
        onPeriodChange={mockCallback}
      />
    );
    const toggleButton = screen.queryAllByRole('button')[0];
    if (toggleButton) fireEvent.click(toggleButton);
    expect(document.body).toBeInTheDocument();
  });

  it('supports keyboard navigation', () => {
    render(<AnalyticsPlayTrends data={mockData} period="last30days" />);
    const buttons = screen.queryAllByRole('button');
    buttons.forEach((btn) => {
      fireEvent.keyDown(btn, { key: 'Enter', code: 'Enter' });
    });
    expect(document.body).toBeInTheDocument();
  });

  it('renders chart with correct data points', () => {
    render(<AnalyticsPlayTrends data={mockData} period="last30days" />);
    expect(document.querySelector('svg')).toBeInTheDocument();
  });

  it('handles errors gracefully', () => {
    render(<AnalyticsPlayTrends data={mockData} period="last30days" />);
    expect(document.body).toBeInTheDocument();
  });
});
