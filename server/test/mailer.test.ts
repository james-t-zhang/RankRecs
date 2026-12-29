import { describe, expect, it, vi } from 'vitest';
import { resendMailer } from '../src/auth/mailer';

const email = { to: 'player@example.com', subject: 'Your code', text: '123456', html: '<p>123456</p>' };

describe('resendMailer', () => {
  it('posts the email to Resend over HTTPS', async () => {
    const fetchImpl = vi.fn(async () => Response.json({ id: 'abc' }));
    await resendMailer('re_test', 'RankRecs <no-reply@mail.rankrecs.app>', fetchImpl).send(email);

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer re_test');
    expect(JSON.parse(init.body as string)).toEqual({
      from: 'RankRecs <no-reply@mail.rankrecs.app>',
      to: ['player@example.com'],
      subject: 'Your code',
      text: '123456',
      html: '<p>123456</p>',
    });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('fails loudly when Resend refuses', async () => {
    const fetchImpl = vi.fn(async () => new Response('{"message":"domain not verified"}', { status: 403 }));
    await expect(resendMailer('re_test', 'x@y.z', fetchImpl).send(email)).rejects.toThrow(/403 .*domain not verified/);
  });
});
