// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { App } from './App.js';
import { resetClientPriceCache } from './hooks/usePrices.js';

beforeEach(() => {
  resetClientPriceCache();
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
});

afterEach(() => {
  resetClientPriceCache();
  cleanup();
  vi.restoreAllMocks();
});

describe('MandiSetu accessibility (axe-core)', () => {
  it('has no axe violations on default Marathi screen', async () => {
    const { container } = render(<App />);
    await screen.findByTestId('rates-status-chip');
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it('has no axe violations in English across Rates and Group Pool tabs', async () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    await screen.findByTestId('rates-status-chip');

    const ratesResults = await axe(container);
    expect(ratesResults.violations).toEqual([]);

    const poolTabs = screen.getAllByRole('tab', { name: /Group Pool/i });
    const firstPoolTab = poolTabs[0];
    if (!firstPoolTab) throw new Error('Pool tab missing');
    fireEvent.click(firstPoolTab);
    await screen.findByRole('progressbar');

    const poolResults = await axe(container);
    expect(poolResults.violations).toEqual([]);
  });
});
