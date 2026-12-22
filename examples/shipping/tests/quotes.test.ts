import { expect, it } from 'vite-plus/test';

import { quoteFor } from '#lib/quotes';

it('charges a fixed price, then one for each unit after the first', () => {
  expect(quoteFor('coffee-250g', 1)).toEqual({ carrier: 'courier', cents: 500 });
  expect(quoteFor('coffee-250g', 11)).toEqual({ carrier: 'freight', cents: 2000 });
});
