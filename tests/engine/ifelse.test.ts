import { describe, it, expect } from 'vitest';
import { render } from '../helpers/render';
import { makeProduct } from '../helpers/fixtures';

const r = (body: string) => render(body, { products: [makeProduct(1, { title: 'Blue Mug', handle: 'blue-mug' })] });
const grade = (n: number) => r(`{{ n = ${n} }}{{ #if={{ n }} >= 90 }}A{{ #ifelse={{ n }} >= 80 }}B{{ #ifelse={{ n }} >= 70 }}C{{ #else }}F{{/if}}`);

describe('{{ #ifelse=BOOLEAN }}', () => {
  it('works as else-if: the first true branch wins', () => {
    expect([95, 85, 75, 10].map(grade)).toEqual(['A', 'B', 'C', 'F']);
  });
  it('the final #else is optional', () => {
    expect(r('{{ #if=0 }}a{{ #ifelse=1 }}b{{/if}}')).toBe('b');
    expect(r('{{ #if=0 }}a{{ #ifelse=0 }}b{{/if}}')).toBe('');
  });
  it('can be chained any number of times', () => {
    const n = 20000;
    let body = '{{ k = 99999 }}{{ #if={{ k }} == 0 }}x0';
    for (let i = 1; i < n; i++) body += `{{ #ifelse={{ k }} == ${i} }}x${i}`;
    body += '{{ #else }}none{{/if}}';
    expect(r(body)).toBe('none');
    expect(r(body.replace('{{ k = 99999 }}', '{{ k = 19999 }}'))).toBe('x19999');
    expect(r(body.replace('{{ k = 99999 }}', '{{ k = 0 }}'))).toBe('x0');
  });
  it('mixes with ordinary nested ifs inside a branch and in several chains', () => {
    expect(r('{{ #if=0 }}a{{ #ifelse=1 }}{{ #if=1 }}in1{{ #else }}in2{{/if}}{{ #ifelse=1 }}c{{/if}}|{{ #if=1 }}p{{ #ifelse=1 }}q{{/if}}')).toBe('in1|p');
  });
  it('values assigned in a branch are seen by later conditions in document order', () => {
    expect(r('{{ #if=0 }}a{{ #ifelse=1 }}{{ x = 5 }}b{{/if}}{{ #if={{ x }} == 5 }}five{{/if}}')).toBe('bfive');
  });
  it('block tools and tokens work inside the conditions', () => {
    expect(r('{{ #if=0 }}a{{ #ifelse={{ #length }}{{ product.handle }}{{/length}} == 8 }}eight{{ #else }}other{{/if}}')).toBe('eight');
  });
  it('a stray #ifelse (outside an #if, or after the #else) is left as text', () => {
    expect(r('a{{ #ifelse=1 }}b')).toBe('a{{ #ifelse=1 }}b');
    expect(r('{{ #if=0 }}a{{ #else }}b{{ #ifelse=1 }}c{{/if}}')).toContain('{{ #ifelse=1 }}');
  });
  it('the owner\'s serial / barcode / sku function', () => {
    const t = '{{ #case=code-39 }}{{ #if={{ {{ product.metafield.productspecs.serial }} != }} && {{ {{ #case=lower }}{{ product.metafield.productspecs.serial }}{{/case}} != na }} }}{{ product.metafield.productspecs.serial }}{{ #ifelse={{ {{ variant.barcode }} != }} }}{{ variant.barcode }}{{ #else }}{{ variant.sku }}{{/if}}{{/case}}';
    const run = (serial: string, barcode: string | null) => {
      const p = makeProduct(1, { metafields: [['productspecs', 'serial', serial]] });
      p.variants[0].barcode = barcode;
      p.variants[0].sku = 'sku x';
      return render('{{ $global:g }}', { products: [p], globals: { g: t } });
    };
    expect(run('s1 ab', null)).toBe('S1-AB');
    expect(run('Na', 'bc 9')).toBe('BC-9');
    expect(run('NA', 'bc 9')).toBe('BC-9');
    expect(run('', 'bc 9 é')).toBe('BC-9-E');
    expect(run('', null)).toBe('SKU-X');
  });
});
