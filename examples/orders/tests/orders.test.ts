import { operationScopes } from '@arbol-ai/nube/testing';
import { expect, it } from 'vite-plus/test';

import { countByStatus, OrderId, placedOrder } from '#lib/orders';

import { app } from '../.nube/app';
import { Scope } from '../auth';

it('places an order an agent can place too, with one scope for both', () => {
  const { createOrder } = app.operations;
  expect(createOrder.http).toMatchObject({ method: 'POST', path: '/v1/orders' });
  expect(createOrder.mcp?.name).toBe('place_order');
  expect(operationScopes(createOrder)).toEqual([Scope.ORDERS_PLACE]);
});

it('counts orders by status', () => {
  const placed = placedOrder({ sku: 'coffee-250g', quantity: 2 });
  expect(OrderId.is(placed.id)).toBe(true);
  expect(countByStatus([placed, placed, { ...placed, status: 'paid' }])).toEqual({ placed: 2, paid: 1 });
});
