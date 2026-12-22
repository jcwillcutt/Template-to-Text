import { describe, it, expect } from 'vitest';
import { variantInStock, productHasStock, initialVariantPick, nextSelectAllStep } from '../../src/ui/stock';
import { makeProduct, makeVariant } from '../helpers/fixtures';
import type { ProductData } from '../../src/domain/types';

const withVariants = (n: number, qty: (number | null)[], tracked: (boolean | null)[] = []): ProductData => {
  const p = makeProduct(n, { variants: qty.length });
  const vs = qty.map((q, k) => makeVariant(n * 10 + k, { inventoryQuantity: q, tracked: tracked[k] ?? true }));
  return { ...p, variants: vs, allVariants: vs };
};

describe('stock rules', () => {
  it('a variant is in stock with more than 0 on hand, or when its inventory is not tracked', () => {
    expect(variantInStock(makeVariant(1, { inventoryQuantity: 3, tracked: true }))).toBe(true);
    expect(variantInStock(makeVariant(1, { inventoryQuantity: 0, tracked: true }))).toBe(false);
    expect(variantInStock(makeVariant(1, { inventoryQuantity: -2, tracked: true }))).toBe(false);
    expect(variantInStock(makeVariant(1, { inventoryQuantity: 0, tracked: false }))).toBe(true);
    expect(variantInStock(makeVariant(1, { inventoryQuantity: null, tracked: null }))).toBe(false);
  });
  it('a product starts with only its in-stock variants; all when all are; none when none are', () => {
    const mixed = withVariants(1, [2, 0, 5]);
    expect(initialVariantPick(mixed)).toEqual([mixed.allVariants[0].id, mixed.allVariants[2].id]);
    expect(initialVariantPick(withVariants(2, [1, 1]))).toBeUndefined();
    expect(initialVariantPick(withVariants(3, [0, 0]))).toEqual([]);
    expect(initialVariantPick(withVariants(4, [0, 0], [true, false]))).toHaveLength(1);
    expect(productHasStock(withVariants(5, [0, 0]))).toBe(false);
    expect(productHasStock(withVariants(6, [0, 0], [true, false]))).toBe(true);
  });
});

describe('Select all shown: three steps', () => {
  const a = withVariants(1, [2, 0]);
  const b = withVariants(2, [1]);
  const page = [a, b];
  it('first ticks the products (in-stock variants), then the left-out variants, then unticks', () => {
    expect(nextSelectAllStep(page, () => false, () => undefined)).toBe('select-in-stock');
    const picks: Record<string, string[] | undefined> = { [a.id]: [a.allVariants[0].id] };
    expect(nextSelectAllStep(page, () => true, (p) => picks[p.id])).toBe('select-all');
    expect(nextSelectAllStep(page, () => true, () => undefined)).toBe('unselect');
  });
  it('skips the second step when nothing was left out', () => {
    expect(nextSelectAllStep([b], () => true, () => undefined)).toBe('unselect');
  });
  it('a product ticked with no variants counts as left out', () => {
    expect(nextSelectAllStep([a], () => true, () => [])).toBe('select-all');
  });
  it('one unticked product on the page restarts at the first step', () => {
    expect(nextSelectAllStep(page, (p) => p.id === a.id, () => undefined)).toBe('select-in-stock');
  });
});
