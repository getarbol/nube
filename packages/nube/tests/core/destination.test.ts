/**
 * `publicDestination`: the URLs a Worker may send a request to for someone it does not control, and every
 * shape it refuses, so a registered server never reaches a private network or the platform's own hosts.
 */
import { describe, expect, it } from 'vite-plus/test';

import { publicDestination } from '../../src/fetch';

describe('publicDestination', () => {
  it('admits https on the default port to a public DNS name', () => {
    expect(publicDestination('https://hooks.example.org/deliveries?id=1')?.href).toBe(
      'https://hooks.example.org/deliveries?id=1'
    );
    expect(publicDestination(new URL('https://api.partner.io/'))?.hostname).toBe('api.partner.io');
    expect(publicDestination('https://hooks.example.org:443/')?.port).toBe('');
  });

  it.each([
    ['plain http', 'http://hooks.example.org/'],
    ['another scheme', 'ftp://hooks.example.org/'],
    ['a port of its own', 'https://hooks.example.org:8443/'],
    ['credentials', 'https://user:secret@hooks.example.org/'],
    ['a user name alone', 'https://user@hooks.example.org/'],
    ['a fragment', 'https://hooks.example.org/#token'],
    ['an IPv4 literal', 'https://203.0.113.10/'],
    ['a private IPv4 literal', 'https://10.0.0.1/'],
    ['the metadata address', 'https://169.254.169.254/latest/meta-data'],
    ['an IPv6 literal', 'https://[2001:db8::1]/'],
    ['a decimal IPv4 host', 'https://2130706433/'],
    ['a single label', 'https://intranet/'],
    ['localhost', 'https://localhost/'],
    ['a name under localhost', 'https://app.localhost/'],
    ['a .local name', 'https://printer.local/'],
    ['a .internal name', 'https://db.internal/'],
    ['a .test name', 'https://service.test/'],
    ['an .onion name', 'https://abcdefghijklmnop.onion/'],
    ['a reverse-lookup name', 'https://1.0.0.127.in-addr.arpa/'],
    ["Cloudflare's own domain", 'https://cloudflare.com/'],
    ["a subdomain of Cloudflare's", 'https://api.cloudflare.com/client/v4'],
    ['an Access domain', 'https://team.cloudflareaccess.com/'],
    ['text that is no URL', 'not a url'],
    ['an empty value', ''],
  ])('refuses %s', (_case, address) => {
    expect(publicDestination(address)).toBeUndefined();
  });

  it('compares the platform domains by label, never by suffix text', () => {
    expect(publicDestination('https://notcloudflare.com/')?.hostname).toBe('notcloudflare.com');
    expect(publicDestination('https://cloudflare.com.example.org/')?.hostname).toBe(
      'cloudflare.com.example.org'
    );
  });
});
