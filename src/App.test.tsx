// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App.js';
import { resetClientPriceCache } from './hooks/usePrices.js';

beforeEach(() => {
  window.sessionStorage.clear();
  resetClientPriceCache();
});

afterEach(() => {
  resetClientPriceCache();
  cleanup();
  vi.restoreAllMocks();
  delete (window as unknown as Record<string, unknown>).speechSynthesis;
  delete (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance;
  delete (window as unknown as Record<string, unknown>).SpeechRecognition;
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

describe('MandiSetu redesigned UI', () => {
  it('defaults to Marathi and updates document.documentElement.lang on language switch', () => {
    render(<App />);
    expect(document.documentElement.lang).toBe('mr');

    fireEvent.click(screen.getByRole('button', { name: 'हिं' }));
    expect(document.documentElement.lang).toBe('hi');

    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(document.documentElement.lang).toBe('en');
  });

  it('enforces weight stepper bounds (1-1000)', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));

    const input = screen.getByLabelText(/Harvest Quantity/i) as HTMLInputElement;
    const decBtn = screen.getByRole('button', { name: /Decrease quantity/i });
    const incBtn = screen.getByRole('button', { name: /Increase quantity/i });

    fireEvent.change(input, { target: { value: '1' } });
    expect(decBtn).toBeDisabled();

    fireEvent.change(input, { target: { value: '1000' } });
    expect(incBtn).toBeDisabled();

    fireEvent.change(input, { target: { value: '1001' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/1 and 1000/i);
  });

  it('renders FPO truck pool progressbar with required aria attributes', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));

    const poolTabs = screen.getAllByRole('tab', { name: /Group Pool/i });
    const firstPoolTab = poolTabs[0];
    if (!firstPoolTab) {
      throw new Error('Group Pool tab not found');
    }
    fireEvent.click(firstPoolTab);

    const progressbar = await screen.findByRole('progressbar');
    expect(progressbar).toHaveAttribute('aria-valuenow', '6.5');
    expect(progressbar).toHaveAttribute('aria-valuemin', '0');
    expect(progressbar).toHaveAttribute('aria-valuemax', '10');
    expect(screen.getByText(/6\.5\/10 quintals filled/i)).toBeInTheDocument();
  });

  it('hides voice listen and mic buttons when Web Speech APIs are unsupported', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));

    expect(screen.queryByRole('button', { name: /Listen summary/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Listen$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Speak$/i })).not.toBeInTheDocument();
  });

  it('shows voice buttons when Web Speech APIs are supported and speaks in current language', async () => {
    const speakMock = vi.fn();
    const cancelMock = vi.fn();
    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      constructor(text: string) {
        this.text = text;
      }
    }
    class MockRecognition {
      lang = '';
      interimResults = false;
      maxAlternatives = 1;
      onresult = null;
      onerror = null;
      onend = null;
      start = vi.fn();
      stop = vi.fn();
    }

    (window as unknown as Record<string, unknown>).speechSynthesis = {
      speak: speakMock,
      cancel: cancelMock,
    };
    (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance = MockUtterance;
    (window as unknown as Record<string, unknown>).SpeechRecognition = MockRecognition;

    render(<App />);
    expect(
      await screen.findByRole('button', { name: 'बोला' }, { timeout: 3000 }),
    ).toBeInTheDocument();

    const listenBtn = screen.getByRole('button', { name: 'ऐका' });
    fireEvent.click(listenBtn);
    await waitFor(() => {
      expect(speakMock).toHaveBeenCalledTimes(1);
    });
    const spoken = speakMock.mock.calls[0]?.[0] as { lang: string };
    expect(spoken.lang).toBe('mr-IN');
  });

  it('shows Offline sample data badge on fallback and Live badge when /api/prices succeeds', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));

    expect(await screen.findByText('Offline sample data')).toBeInTheDocument();

    cleanup();

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          rows: [
            {
              market: 'Lasalgaon',
              commodity: 'Onion',
              grade: 'Grade A',
              unit: '₹/quintal',
              modalPrice: 2650,
              minPrice: 2350,
              maxPrice: 2850,
              date: '2026-12-08',
              source: 'data.gov.in Agmarknet',
            },
          ],
          updatedDate: '2026-12-08',
        }),
      }),
    );

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(
      await screen.findByText('Live: data.gov.in Agmarknet - updated 2026-12-08'),
    ).toBeInTheDocument();
  });

  it('renders Corn (Maize) and Cotton crop cards and allows keyboard/button selection', () => {
    render(<App />);
    const cornBtn = screen.getByRole('button', { name: /मका • Corn/i });
    const cottonBtn = screen.getByRole('button', { name: /कापूस • Cotton/i });

    expect(cornBtn).toBeInTheDocument();
    expect(cottonBtn).toBeInTheDocument();

    cornBtn.focus();
    expect(cornBtn).toHaveFocus();
    fireEvent.click(cornBtn);
    expect(cornBtn).toHaveAttribute('aria-pressed', 'true');

    cottonBtn.focus();
    expect(cottonBtn).toHaveFocus();
    fireEvent.click(cottonBtn);
    expect(cottonBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('opens AI advice dialog only on click, fetches /api/advise lazily, closes on Esc, and returns focus', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.startsWith('/api/advise')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            source: 'gemini',
            model: 'gemini-2.5-flash',
            verifiedFacts: ['Lasalgaon: ₹2,620'],
            suggestion: 'Lasalgaon offers strong net realization.',
            summary: 'Lasalgaon offers strong net realization.',
            keyRisks: ['Verify moisture'],
            actionChecklist: ['Check weighbridge'],
            disclaimer: 'Estimates only, not guaranteed.',
          }),
        });
      }
      return Promise.reject(new Error('offline'));
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));

    // /api/advise must NOT be called before clicking the advice button
    const adviseCallsBefore = fetchMock.mock.calls.filter((c) =>
      String(c[0]).startsWith('/api/advise'),
    );
    expect(adviseCallsBefore).toHaveLength(0);

    const adviceButtons = screen.getAllByRole('button', { name: /Check AI advice/i });
    const topAdviceBtn = adviceButtons[0];
    if (!topAdviceBtn) throw new Error('Check AI advice button missing');

    topAdviceBtn.focus();
    fireEvent.click(topAdviceBtn);

    const dialog = await screen.findByRole('dialog', {}, { timeout: 3000 });
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    await waitFor(() => {
      const adviseCallsAfter = fetchMock.mock.calls.filter((c) =>
        String(c[0]).startsWith('/api/advise'),
      );
      expect(adviseCallsAfter.length).toBeGreaterThanOrEqual(1);
    });

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(topAdviceBtn).toHaveFocus();
  });

  it('renders Live Rates chip for live-today, live-older, and fallback states, and aria-hidden header SVG', async () => {
    const today = new Date().toISOString().slice(0, 10);

    // 1) Live today
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          rows: [
            {
              market: 'Lasalgaon',
              commodity: 'Onion',
              grade: 'Grade A',
              unit: '₹/quintal',
              modalPrice: 2650,
              minPrice: 2350,
              maxPrice: 2850,
              date: today,
              source: 'data.gov.in Agmarknet',
            },
          ],
          updatedDate: today,
        }),
      }),
    );

    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(await screen.findByTestId('rates-status-chip')).toHaveTextContent(
      'Live Mandi Rates: Today',
    );

    // Header sketch SVG wrapper must be aria-hidden
    const header = container.querySelector('header');
    const sketchWrapper = header?.querySelector('[aria-hidden="true"]');
    expect(sketchWrapper).toBeInTheDocument();

    // Carousel indicator count equals crop count (5)
    const indicators = screen.getByTestId('crop-carousel-indicators');
    expect(indicators.children).toHaveLength(5);

    cleanup();
    resetClientPriceCache();

    // 2) Live older date
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          rows: [
            {
              market: 'Lasalgaon',
              commodity: 'Onion',
              grade: 'Grade A',
              unit: '₹/quintal',
              modalPrice: 2650,
              minPrice: 2350,
              maxPrice: 2850,
              date: '2026-12-01',
              source: 'data.gov.in Agmarknet',
            },
          ],
          updatedDate: '2026-12-01',
        }),
      }),
    );

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(await screen.findByTestId('rates-status-chip')).toHaveTextContent('Live: 2026-12-01');

    cleanup();
    resetClientPriceCache();

    // 3) Fallback
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(await screen.findByTestId('rates-status-chip')).toHaveTextContent('Sample data');
  });

  it('opens grade pill popover and filters results by grade', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));

    const gradePill = screen.getByRole('button', { name: /Grade:\s*All grades/i });
    expect(gradePill).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(gradePill);
    expect(gradePill).toHaveAttribute('aria-expanded', 'true');

    const gradeAOption = screen.getByRole('option', { name: 'Grade A' });
    fireEvent.click(gradeAOption);

    expect(screen.getByRole('button', { name: /Grade:\s*Grade A/i })).toBeInTheDocument();
  });

  it('displays Verified/Estimated/AI legend, Data details disclosure, Why this ranking, and dismisses first-run guide', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));

    expect(screen.getByLabelText('Number labels')).toBeInTheDocument();
    expect(screen.getAllByText(/Verified \(source, date\)/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Estimated \(editable\)/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Why this ranking\?/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Data details/i).length).toBeGreaterThan(0);

    const dismissGuideBtn = screen.getByRole('button', { name: 'Got it' });
    fireEvent.click(dismissGuideBtn);
    expect(screen.queryByRole('button', { name: 'Got it' })).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem('mandisetu:guide-dismissed:v1')).toBe('1');
  });

  it('creates a selling request from best-net card and displays it in My Sales timeline', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));

    const createBtn = screen.getByRole('button', { name: /Create selling request/i });
    fireEvent.click(createBtn);

    expect(await screen.findByText(/My Sales & Dispatch Tracker/i)).toBeInTheDocument();
    expect(screen.getByText(/Demo workflow/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Activity log/i).length).toBeGreaterThan(0);
  });
});
