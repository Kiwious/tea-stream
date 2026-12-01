import { parseBoolean } from './parse-boolean.util'

describe('parseBoolean', () => {
	it.each([
		['true', true],
		['false', false],
		[' TRUE ', true],
		['False', false]
	])('parses %p as %p', (input, expected) => {
		expect(parseBoolean(input)).toBe(expected)
	})

	it('passes real booleans through', () => {
		expect(parseBoolean(true as any)).toBe(true)
	})

	it.each(['yes', '1', ''])('throws on invalid value %p', input => {
		expect(() => parseBoolean(input)).toThrow()
	})
})
