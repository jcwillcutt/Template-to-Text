// Which variants count as in stock, and which variants a product starts with when it is ticked. Pure, so it is tested.
import type { ProductData, VariantData } from '../domain/types';

// In stock: more than 0 on hand, or inventory not tracked (an untracked variant can always be sold).
export const variantInStock = (v: VariantData): boolean => v.tracked === false || (v.inventoryQuantity ?? 0) > 0;

export const productHasStock = (p: ProductData): boolean => p.allVariants.some(variantInStock);

// The variant ids a freshly ticked product starts with: undefined when every variant is in stock (no narrowing, i.e.
// all variants), otherwise just the in-stock ones -- an empty list when none are in stock.
export function initialVariantPick(p: ProductData): string[] | undefined {
  const inStock = p.allVariants.filter(variantInStock);
  return inStock.length === p.allVariants.length ? undefined : inStock.map((v) => v.id);
}

// What the next click on "Select all shown" does to the products on the page:
//   select-in-stock  -- some products are not ticked yet: tick them, with their in-stock variants only;
//   select-all       -- all are ticked but some have variants left unticked: tick every variant;
//   unselect         -- everything is ticked: untick all of them.
export type SelectAllStep = 'select-in-stock' | 'select-all' | 'unselect';

export function nextSelectAllStep(
  page: ProductData[],
  isSelected: (p: ProductData) => boolean,
  pickOf: (p: ProductData) => string[] | undefined,
): SelectAllStep {
  if (page.some((p) => !isSelected(p))) return 'select-in-stock';
  const narrowed = page.some((p) => {
    const pick = pickOf(p);
    return pick !== undefined && pick.length < p.allVariants.length;
  });
  return narrowed ? 'select-all' : 'unselect';
}
