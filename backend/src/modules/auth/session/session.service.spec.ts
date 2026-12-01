import {
	BadRequestException,
	ConflictException,
	NotFoundException,
	UnauthorizedException
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import { verify } from 'argon2'
import { Secret, TOTP } from 'otpauth'

import { PrismaService } from '@/src/core/prisma/prisma.service'
import { RedisService } from '@/src/core/redis/redis.service'

import { VerificationService } from '../verification/verification.service'

import { SessionService } from './session.service'

// argon2 is native, verification pulls in the mailer, metadata pulls in geoip
jest.mock('argon2', () => ({ verify: jest.fn() }))
jest.mock('../verification/verification.service', () => ({
	VerificationService: class {}
}))
jest.mock('@/src/shared/utils/session-metadata.util', () => ({
	getSessionMetadata: () => ({ device: 'test' })
}))

describe('SessionService', () => {
	let service: SessionService

	const prisma = { user: { findFirst: jest.fn() } }
	const redis = {
		client: { get: jest.fn(), keys: jest.fn(), del: jest.fn() }
	}
	const verificationService = { sendVerificationToken: jest.fn() }
	const config = {
		getOrThrow: jest.fn((key: string) =>
			key === 'SESSION_FOLDER' ? 'sessions:' : key
		)
	}

	const verifiedUser = {
		id: 'u1',
		email: 'tea@stream.dev',
		password: 'hash',
		isDeactivated: false,
		isEmailVerified: true,
		isTotpEnabled: false,
		totpSecret: null as string | null
	}

	const makeReq = () =>
		({
			session: {
				id: 'current',
				save: jest.fn(cb => cb())
			}
		}) as any

	const input = { login: 'tea', password: 'secret' }

	beforeEach(async () => {
		jest.clearAllMocks()

		const module = await Test.createTestingModule({
			providers: [
				SessionService,
				{ provide: PrismaService, useValue: prisma },
				{ provide: RedisService, useValue: redis },
				{ provide: ConfigService, useValue: config },
				{ provide: VerificationService, useValue: verificationService }
			]
		}).compile()

		service = module.get(SessionService)
	})

	describe('login', () => {
		it('throws when the user does not exist', async () => {
			prisma.user.findFirst.mockResolvedValue(null)

			await expect(service.login(makeReq(), input, 'ua')).rejects.toThrow(
				NotFoundException
			)
		})

		it('treats deactivated accounts as not found', async () => {
			prisma.user.findFirst.mockResolvedValue({
				...verifiedUser,
				isDeactivated: true
			})

			await expect(service.login(makeReq(), input, 'ua')).rejects.toThrow(
				NotFoundException
			)
		})

		it('rejects a wrong password', async () => {
			prisma.user.findFirst.mockResolvedValue(verifiedUser)
			jest.mocked(verify).mockResolvedValue(false)

			await expect(service.login(makeReq(), input, 'ua')).rejects.toThrow(
				UnauthorizedException
			)
		})

		it('resends verification mail for unverified accounts', async () => {
			const user = { ...verifiedUser, isEmailVerified: false }
			prisma.user.findFirst.mockResolvedValue(user)
			jest.mocked(verify).mockResolvedValue(true)

			await expect(service.login(makeReq(), input, 'ua')).rejects.toThrow(
				BadRequestException
			)
			expect(
				verificationService.sendVerificationToken
			).toHaveBeenCalledWith(user)
		})

		it('saves the session on success', async () => {
			prisma.user.findFirst.mockResolvedValue(verifiedUser)
			jest.mocked(verify).mockResolvedValue(true)
			const req = makeReq()

			await expect(service.login(req, input, 'ua')).resolves.toEqual({
				user: verifiedUser
			})
			expect(req.session.userId).toBe('u1')
			expect(req.session.metadata).toEqual({ device: 'test' })
			expect(req.session.save).toHaveBeenCalled()
		})

		describe('with 2FA enabled', () => {
			const secret = new Secret().base32
			const totpUser = {
				...verifiedUser,
				isTotpEnabled: true,
				totpSecret: secret
			}

			beforeEach(() => {
				prisma.user.findFirst.mockResolvedValue(totpUser)
				jest.mocked(verify).mockResolvedValue(true)
			})

			it('asks for a pin when none was given', async () => {
				const req = makeReq()

				await expect(service.login(req, input, 'ua')).resolves.toEqual({
					message: expect.stringContaining('Pin')
				})
				expect(req.session.save).not.toHaveBeenCalled()
			})

			it('rejects an invalid pin', async () => {
				await expect(
					service.login(makeReq(), { ...input, pin: '000000' }, 'ua')
				).rejects.toThrow('Invalid code')
			})

			it('accepts a valid pin', async () => {
				const pin = new TOTP({ secret }).generate()

				await expect(
					service.login(makeReq(), { ...input, pin }, 'ua')
				).resolves.toEqual({ user: totpUser })
			})
		})
	})

	describe('remove', () => {
		it('does not allow removing the current session', async () => {
			await expect(service.remove(makeReq(), 'current')).rejects.toThrow(
				ConflictException
			)
			expect(redis.client.del).not.toHaveBeenCalled()
		})

		it('deletes another session from redis', async () => {
			await expect(service.remove(makeReq(), 'other')).resolves.toBe(true)
			expect(redis.client.del).toHaveBeenCalledWith('sessions:other')
		})
	})

	describe('findByUser', () => {
		it('returns only the users sessions, newest first', async () => {
			const sessions: Record<string, object> = {
				'sessions:a': { userId: 'u1', createdAt: '2026-01-01' },
				'sessions:b': {
					userId: 'someone-else',
					createdAt: '2026-01-02'
				},
				'sessions:c': { userId: 'u1', createdAt: '2026-01-03' }
			}
			redis.client.keys.mockResolvedValue(Object.keys(sessions))
			redis.client.get.mockImplementation((key: string) =>
				Promise.resolve(JSON.stringify(sessions[key]))
			)
			const req = makeReq()
			req.session.userId = 'u1'

			const result = await service.findByUser(req)

			expect(result?.map(s => s.id)).toEqual(['c', 'a'])
		})
	})
})
