import Ajv from 'ajv/dist/2020';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createBlueprint, normalizeBlueprint, SCHEMA_VERSION } from '../src';
import { POPUP_BLUEPRINT, POPUP_BONUS_BLUEPRINT } from './fixtures/popup';

const schema = JSON.parse(readFileSync(join(__dirname, '../schema/blueprint.schema.json'), 'utf8'));
const validate = new Ajv({ strict: false }).compile(schema);

describe('JSON Schema', () => {
  it('accepts the fixtures and everything normalizeBlueprint produces', () => {
    for (const bp of [POPUP_BLUEPRINT, POPUP_BONUS_BLUEPRINT, normalizeBlueprint({}), normalizeBlueprint({ nodes: 5, links: 'x', kind: 'nope' })]) {
      expect(validate(bp), JSON.stringify(validate.errors)).toBe(true);
    }
    const full = createBlueprint({
      name: 'Card',
      kind: 'component',
      component: { type: 'bp-card', label: 'Card', html: '<div></div>', css: '', params: [{ id: 'delay', type: 'number', default: 300 }] },
      variables: [{ id: 'v1', name: 'count', type: 'number', default: 0 }],
      nodes: [{ id: 'n1', type: 'event.start', pos: [0, 0] }],
      comments: [{ id: 'c1', text: 'Hi', pos: [0, 0], size: [100, 60] }],
      editor: { pan: [0, 0], zoom: 1 },
    });
    expect(validate(full), JSON.stringify(validate.errors)).toBe(true);
  });

  it('rejects broken data and matches SCHEMA_VERSION', () => {
    expect(validate({ ...POPUP_BLUEPRINT, kind: 'weird' })).toBe(false);
    expect(validate({ ...POPUP_BLUEPRINT, links: [{ from: ['a'], to: ['b', 'c'] }] })).toBe(false);
    expect(schema.properties.schema.const ?? SCHEMA_VERSION).toBe(SCHEMA_VERSION);
  });
});
