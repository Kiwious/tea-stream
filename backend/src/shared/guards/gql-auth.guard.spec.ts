import { UnauthorizedException } from '@nestjs/common'
import { GqlExecutionContext } from '@nestjs/graphql'

import { GqlAuthGuard } from './gql-auth.guard'

describe('GqlAuthGuard', () => {
	const prisma = { user: { findUnique: jest.fn() } }
	const guard = new GqlAuthGuard(prisma as any)

	const contextWith = (req: any) => {
		jest.spyOn(GqlExecutionContext, 'create').mockReturnValue({
			getContext: () => ({ req })
		} as any)
		return {} as any
	}

	beforeEach(() => jest.clearAllMocks())

	it('rejects a request without session user', async () => {
		const ctx = contextWith({ session: {} })

		await expect(guard.canActivate(ctx)).rejects.toThrow(
			UnauthorizedException
		)
		expect(prisma.user.findUnique).not.toHaveBeenCalled()
	})

	it('rejects when the session user no longer exists', async () => {
		prisma.user.findUnique.mockResolvedValue(null)

		await expect(
			guard.canActivate(contextWith({ session: { userId: 'u1' } }))
		).rejects.toThrow(UnauthorizedException)
	})

	it('attaches the user to the request and allows access', async () => {
		const user = { id: 'u1' }
		const req: any = { session: { userId: 'u1' } }
		prisma.user.findUnique.mockResolvedValue(user)

		await expect(guard.canActivate(contextWith(req))).resolves.toBe(true)
		expect(req.user).toBe(user)
		expect(prisma.user.findUnique).toHaveBeenCalledWith({
			where: { id: 'u1' }
		})
	})
})
