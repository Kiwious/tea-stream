import { BadRequestException } from '@nestjs/common'

import { checkTokenExpired } from './check-token-expired.util'

describe('checkTokenExpired', () => {
	const tokenExpiringIn = (ms: number) =>
		({ expiresIn: new Date(Date.now() + ms) }) as any

	it('does nothing for a valid token', () => {
		expect(() => checkTokenExpired(tokenExpiringIn(60_000))).not.toThrow()
	})

	it('throws BadRequestException for an expired token', () => {
		expect(() => checkTokenExpired(tokenExpiringIn(-1))).toThrow(
			BadRequestException
		)
	})
})
