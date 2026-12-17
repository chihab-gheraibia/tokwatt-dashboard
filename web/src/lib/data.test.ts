import {describe, expect, it} from 'vitest';
import {applyFilters, geomean, groupAgg, hasNum, median, toCSV} from './data';
import {DEFAULT_FILTERS} from './types';

const rows = [
  {estimate_id: 'E1', family: 'text', task: 'chat_short', source_id: 'S1', source_name: 'Source 1', energy_wh_numeric: '0.5', energy_wh_harmonized_numeric: '1', method: 'measured'},
  {estimate_id: 'E2', family: 'image', task: 'image', source_id: 'S2', source_name: 'Source 2', energy_wh_numeric: '', energy_wh_harmonized_numeric: '', method: 'estimated_from_tokens'},
  {estimate_id: 'E3', family: 'text', task: 'chat_short', source_id: 'S1', source_name: 'Source 1', energy_wh_numeric: '2', energy_wh_harmonized_numeric: '4', method: 'measured'},
];

describe('data helpers', () => {
  it('recognizes only finite numeric strings', () => {
    expect(hasNum('0.25')).toBe(true);
    expect(hasNum('')).toBe(false);
    expect(hasNum('NaN')).toBe(false);
    expect(hasNum('Infinity')).toBe(false);
    expect(hasNum(null)).toBe(false);
  });

  it('applies shared filters', () => {
    expect(applyFilters(rows, DEFAULT_FILTERS)).toHaveLength(3);
    expect(applyFilters(rows, {...DEFAULT_FILTERS, family: 'text'})).toHaveLength(2);
    expect(applyFilters(rows, {...DEFAULT_FILTERS, source: 'Source 1'})).toHaveLength(2);
    expect(applyFilters(rows, {...DEFAULT_FILTERS, q: 'E3'})).toHaveLength(1);
  });

  it('aggregates groups including count for missing numeric values', () => {
    expect(groupAgg(rows, 'family', 'energy_wh_numeric', 'count').find(item => item.label === 'text')?.value).toBe(2);
    expect(groupAgg(rows, 'family', 'energy_wh_numeric', 'sum').find(item => item.label === 'text')?.value).toBe(2.5);
  });

  it('computes robust and geometric summaries', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(geomean([1, 4])).toBe(2);
  });

  it('escapes CSV values', () => {
    expect(toCSV([{label: 'a,b', note: 'say "hi"'}]).split('\n')[1]).toBe('"a,b","say ""hi"""');
  });
});
