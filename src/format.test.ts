import { describe, expect, it } from 'vitest';
import { formatAttributes, formatPrice, formatRelative, formatVolume } from './format';

describe('format', () => {
  it('formats shelf prices in EUR', () => {
    expect(formatPrice(45.99).replace(/\s/g, ' ')).toBe('45,99 €');
  });

  it('formats bottle sizes in ml, or litres from 1 l', () => {
    expect(formatVolume(700)).toBe('700 ml');
    expect(formatVolume(1000)).toBe('1 l');
    expect(formatVolume(1750)).toBe('1,75 l');
  });

  it('joins known attributes', () => {
    expect(formatAttributes({ ageYears: 12, volumeMl: 700, abv: 40 })).toBe('12 yo · 700 ml · 40%');
    expect(formatAttributes({ ageYears: null, volumeMl: 1000, abv: null })).toBe('1 l');
    expect(formatAttributes({ volumeMl: 1750 })).toBe('1,75 l');
    expect(formatAttributes({})).toBe('');
    expect(formatAttributes({ abv: 43.5 })).toBe('43,5%');
  });

  it('formats relative times', () => {
    const now = Date.parse('2026-12-01T12:00:00Z');
    expect(formatRelative('2026-12-01T09:00:00Z', now)).toBe('3 hours ago');
    expect(formatRelative('2026-11-30T12:00:00Z', now)).toBe('yesterday');
    expect(formatRelative('2026-12-01T11:59:30Z', now)).toBe('just now');
    expect(formatRelative('2026-12-01T11:00:20Z', now)).toBe('59 minutes ago');
    expect(formatRelative('2026-11-30T12:20:00Z', now)).toBe('23 hours ago');
  });
});
