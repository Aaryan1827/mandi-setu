// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

afterEach(() => {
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
    expect(screen.getByRole('button', { name: 'बोला' })).toBeInTheDocument();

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
});
