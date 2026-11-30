import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ApiError } from './api';
import { App } from './App';
import { idToken, initAuth, isLocalMode, isSignedIn } from './auth';
import { ErrorBox, StatusTag } from './components';
import { inr } from './format';

afterEach(async () => {
  cleanup(); vi.restoreAllMocks(); localStorage.clear(); window.history.pushState({}, '', '/');
  await initAuth(() => Promise.reject(new Error('reset')));
});

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('display helpers', () => {
  test('formats paise as Indian rupees', () => {
    expect(inr(3_540_000)).toBe('₹35,400.00');
    expect(inr(1_00_00_000_00)).toBe('₹1,00,00,000.00');
  });

  test('errors show what to do next', () => {
    render(<ErrorBox error={new ApiError('NOT_CONFIGURED', 'WhatsApp is not configured', 'Set WHATSAPP_PHONE_NUMBER_ID', null, 503)} />);
    expect(screen.getByRole('alert').textContent).toContain('WhatsApp is not configured');
    expect(screen.getByRole('alert').textContent).toContain('Set WHATSAPP_PHONE_NUMBER_ID');
  });

  test('spec status labels', () => {
    render(<><StatusTag status="confirmed" /><StatusTag status="needsConfirmation" /><StatusTag status="missing" /></>);
    expect(screen.getByText('Confirmed')).toBeTruthy();
    expect(screen.getByText('Needs confirmation')).toBeTruthy();
    expect(screen.getByText('Missing')).toBeTruthy();
  });
});

describe('routing', () => {
  test('signed-out visitors see sign in', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Buy in bulk/ })).toBeTruthy();
  });

  test('dealer agreement page needs no sign-in and gates acceptance behind consent and OTP', async () => {
    window.history.pushState({}, '', '/agreement/abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ');
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/otp')) return json({ expiresAt: '2030-01-01T00:10:00Z' });
      return json({ text: 'PURCHASE AGREEMENT\nTotal payable: ₹35,400.00', sha256: 'a'.repeat(64), status: 'open', dealerName: 'Naroda Metal Fittings', buyerName: 'Jadhav Welding Works' });
    });
    render(<App />);
    await waitFor(() => expect(screen.getByText(/Total payable/)).toBeTruthy());
    const sendOtp = screen.getByRole('button', { name: /Send OTP/ });
    expect((sendOtp as HTMLButtonElement).disabled).toBe(true);
    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(sendOtp);
    await waitFor(() => expect(screen.getByLabelText('6-digit OTP')).toBeTruthy());
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('/api/public/agreements/') && String(u).endsWith('/otp'))).toBe(true);
    expect(fetchMock.mock.calls.every(([, init]) => !(init?.headers as Record<string, string> | undefined)?.authorization)).toBe(true);
  });
});
describe('local mode (docker compose up)', () => {
  const local = { region: '', userPoolId: '', userPoolClientId: '', localMode: true };
  test('needs no sign-in and sends no Cognito token', async () => {
    expect(isSignedIn()).toBe(false);
    await initAuth(async () => local);
    expect(isLocalMode()).toBe(true);
    expect(isSignedIn()).toBe(true);
    expect(await idToken()).toBe('local-mode');
  });
  test('a missing config keeps the normal sign-in page', async () => {
    await initAuth(() => Promise.reject(new Error('Configuration missing')));
    expect(isLocalMode()).toBe(false);
    expect(isSignedIn()).toBe(false);
  });
  test('opens straight on the purchases screen, without a sign-out button', async () => {
    await initAuth(async () => local);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json([]));
    render(<App />);
    await waitFor(() => expect(screen.getByText('No purchases yet.')).toBeTruthy());
    expect(screen.getByRole('heading', { name: 'Tell me what you need' })).toBeTruthy();
    expect(screen.getAllByText('Local mode').length).toBeGreaterThan(0);
    expect(screen.queryByText('Sign out')).toBeNull();
    expect(screen.queryByRole('heading', { name: /Buy in bulk/ })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(screen.queryByText('Sign out')).toBeNull();
  });
});
