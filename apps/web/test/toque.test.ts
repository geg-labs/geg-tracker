import { describe, expect, it } from 'vitest';
import { soComMouse } from '../so-com-mouse';

describe('hover só com mouse', () => {
  it('prende o :hover e deixa os outros estados e a media query', () => {
    expect(soComMouse('.a:hover, .a:focus-visible{}')).toBe(
      '.a:where([data-mouse] *):hover, .a:focus-visible{}',
    );
    expect(soComMouse('.a:is(:hover, :focus) i{}')).toBe(
      '.a:is(:where([data-mouse] *):hover, :focus) i{}',
    );
    expect(soComMouse('@media (hover:hover){.a{}}@media (hover: hover){}')).toBe(
      '@media (hover:hover){.a{}}@media (hover: hover){}',
    );
  });
});
