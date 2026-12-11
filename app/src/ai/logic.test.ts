import { describe, expect, it } from 'vitest'
import { aiTargets, changedPaths, consentId, parseStatus, providerName, statusLine } from './logic'
import type { InputFile } from '../engine/shared/types'

const f = (o: Partial<InputFile>): InputFile => ({ path: 'a.pdf', name: 'a.pdf', kind: 'villamos', isImage: false, ...o }) as InputFile

describe('parseStatus', () => {
  it('accepts the server reply', () => {
    expect(parseStatus({ ai: true, model: 'm', provider: 'anthropic', local: false })).toEqual({
      ai: true,
      model: 'm',
      provider: 'anthropic',
      local: false,
    })
  })
  it('rejects anything else (e.g. a web page or no server)', () => {
    expect(parseStatus(null)).toBeNull()
    expect(parseStatus('<html>')).toBeNull()
    expect(parseStatus({ foo: 1 })).toBeNull()
  })
})

describe('labels', () => {
  const on = { ai: true, model: 'claude-x', provider: 'anthropic', local: false }
  it('states the three cases', () => {
    expect(statusLine(null)).toBe('MI: kikapcsolva')
    expect(statusLine({ ...on, ai: false })).toBe('MI: kikapcsolva')
    expect(statusLine(on)).toBe('MI: Claude (felhő)')
    expect(statusLine({ ...on, browser: true })).toBe('MI: Claude (saját kulcs)')
    expect(statusLine({ ...on, provider: 'openai', local: true })).toBe('MI: helyi modell')
  })
  it('names where the image goes', () => {
    expect(providerName(on)).toContain('Anthropic')
    expect(providerName({ ...on, provider: 'openai', local: true })).toContain('helyi')
  })
  it('a different model needs a new consent', () => {
    expect(consentId(on)).not.toBe(consentId({ ...on, model: 'other' }))
  })
})

describe('aiTargets', () => {
  it('picks scanned utility invoices and scans of unknown kind, not fuel', () => {
    const files = [
      f({ path: 'scan.jpg', isImage: true }),
      f({ path: 'x.jpg', isImage: true, kind: 'ismeretlen' }),
      f({ path: 'uzem.jpg', isImage: true, kind: 'uzemanyag' }),
      f({ path: 'ures.pdf', text: '  ' }),
    ]
    expect(aiTargets(files)).toEqual(['scan.jpg', 'x.jpg', 'ures.pdf'])
  })
  it('skips text invoices the rules can read, and non-utility kinds', () => {
    const files = [
      f({ path: 'hr.pdf', kind: 'letszam', text: 'valami' }),
      f({ path: 'ok.pdf', text: 'Fogyasztás: 1 200 kWh\nSzámlázott időszak: 2025.01.01 - 2025.01.31' }),
    ]
    expect(aiTargets(files)).not.toContain('hr.pdf')
  })
  it('picks a utility text with no quantity the rules can find', () => {
    expect(aiTargets([f({ path: 'idegen.pdf', text: 'Teljesen ismeretlen elrendezés, számok nélkül.' })])).toEqual(['idegen.pdf'])
  })
})

describe('changedPaths', () => {
  it('lists the files whose reading changed', () => {
    const a = [f({ path: '1' }), f({ path: '2' })]
    const b = [a[0]!, { ...a[1]!, json: { ai: {} } }]
    expect(changedPaths(a, b)).toEqual(['2'])
  })
})
