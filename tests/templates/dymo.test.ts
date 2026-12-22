import { readFileSync } from 'fs';
import { describe, it, expect } from 'vitest';
import { render } from '../helpers/render';
import { makeProduct } from '../helpers/fixtures';
import { unrecognizedFunctions } from '../../src/engine/index';
import { bracesBalanced } from '../../src/engine/scan';

const read = (f: string) => readFileSync(`templates/${f}`, 'utf8');
// The owner's serial global (serial metafield unless empty or "na", else barcode, else SKU; Code 39 safe).
const serial =
  '{{ #case=code-39 }}{{ #if={{ {{ product.metafield.productspecs.serial }} != }} && {{ {{ #case=lower }}{{ product.metafield.productspecs.serial }}{{/case}} != na }} }}{{ product.metafield.productspecs.serial }}{{ #ifelse={{ {{ variant.barcode }} != }} }}{{ variant.barcode }}{{ #else }}{{ variant.sku }}{{/if}}{{/case}}';
const globals = { serial, domain: 'willcuttguitar', image: 'iVBORw0KGgo=' };

function products() {
  const a = makeProduct(1, { title: 'Fender Player II Stratocaster & Gig Bag', handle: 'fender-strat', metafields: [['productspecs', 'serial', 'mx24-1']] });
  a.variants[0].compareAtPrice = '899.99';
  a.variants[0].price = '749.99';
  const b = makeProduct(2, { title: 'Slinky <Strings>', handle: 'slinky', variants: 2, metafields: [['productspecs', 'serial', 'NA']] });
  b.variants[0].barcode = '749699122213';
  b.variants[1].barcode = null;
  b.variants[1].sku = 'eb 2221';
  return [a, b];
}
const out = (f: string) => render(read(f), { products: products(), globals });
const all = (s: string, re: RegExp) => Array.from(s.matchAll(re), (m) => m[1]);

describe('DYMO HTML label templates', () => {
  for (const f of ['406-dymo.html', '419-dymo.html', '406-419-dymo.html']) {
    it(`${f}: no unrecognized functions, balanced braces`, () => {
      expect(unrecognizedFunctions(read(f))).toEqual([]);
      expect(bracesBalanced(read(f))).toBe(true);
    });
  }
  it('406: one 4 x 2.125 in label per selected variant, with the serial barcode, the QR link and the box', () => {
    const html = out('406-dymo.html');
    expect(all(html, /class="label (l\d+)"/g)).toEqual(['l406', 'l406', 'l406']);
    expect(html).toContain('@page l406 { size: 3.96875in 2.125in; margin: 0; }');
    expect(all(html, /data-code="([^"]*)"/g)).toEqual(['MX24-1', '749699122213', 'EB-2221']);
    // as in 406-DYMO.label, the QR uses the domain global followed by "s.com"
    expect(html).toContain('data=https%3A%2F%2Fwillcuttguitars.com%2Fproducts%2Ffender-strat');
    expect(html).toContain('Fender Player II Strat &amp;'); // wrapped at 27 characters, as in the DYMO file
    expect(html).toContain('class="obj rect"');
  });
  it('419: one 4 x 2.31 in label per variant with variant title, price (struck compare-at), image and QR', () => {
    const html = out('419-dymo.html');
    expect(all(html, /class="label (l\d+)"/g)).toEqual(['l419', 'l419', 'l419']);
    expect(html).toContain('@page l419 { size: 3.96875in 2.31319in; margin: 0; }');
    expect(html).toContain('<span>Price: <s><i>$899.99</i></s> $749.99</span>');
    expect(html).toContain('Slinky &lt;Strings&gt; - V0');
    expect(html).toContain('src="data:image/png;base64,iVBORw0KGgo="');
    expect(html).toContain('data=https%3A%2F%2Fwillcuttguitar.com%2Fproducts%2Fslinky');
  });
  it('406-419: one file alternating 419 then 406 for each variant, each label on its own page size', () => {
    const html = out('406-419-dymo.html');
    expect(all(html, /class="label (l\d+)"/g)).toEqual(['l419', 'l406', 'l419', 'l406', 'l419', 'l406']);
    expect(html).toContain('.l406 { page: l406;');
    expect(html).toContain('.l419 { page: l419;');
  });
  it('the Code 39 barcode is as wide as its box allows, in whole printer dots per bar (no fixed DYMO size)', () => {
    const html = out('419-dymo.html');
    expect(html).toContain('var WIDE = 3, QUIET = 10, DOT_DPI = 300;');
    expect(html).toContain('var dots = Math.max(1, Math.floor((boxInches * dpi) / x));');
    expect(html).toContain("window.addEventListener('beforeprint'");
    expect(html).toContain("'*':'nwnnwnwnn'");
    expect(html).toContain('.qr img, .image img { display: block; width: 100%; height: 100%; object-fit: contain; }');
  });
});
