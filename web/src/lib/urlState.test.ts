import {describe, expect, it} from 'vitest';
import {decodeState, encodeState} from './urlState';

describe('url state', () => {
  it('round-trips filters and chart settings', () => {
    const state = {filters: {family: 'text', q: 'Jegham'}, chartStates: {distribution: {bins: 18, kind: 'histogram'}}};
    const encoded = encodeState(state);
    expect(encoded.length).toBeGreaterThan(0);
    expect(decodeState<any>(encoded)).toEqual(state);
  });

  it('rejects invalid state instead of throwing', () => {
    expect(decodeState('not-base64')).toBeNull();
    expect(decodeState(null)).toBeNull();
  });
});
