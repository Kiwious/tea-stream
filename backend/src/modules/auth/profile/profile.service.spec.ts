import { Test } from '@nestjs/testing'

import { PrismaService } from '@/src/core/prisma/prisma.service'

import { StorageService } from '../../libs/storage/storage.service'

import { ProfileService } from './profile.service'

// sharp is native, storage pulls in the S3 client
jest.mock('sharp', () => jest.fn())
jest.mock('../../libs/storage/storage.service', () => ({
	StorageService: class {}
}))

describe('ProfileService social links', () => {
	let service: ProfileService

	const prisma = { socialLink: { update: jest.fn(), delete: jest.fn() } }
	const user = { id: 'u1' } as any
	const ownLink = { id: 'l1', userId: 'u1' }

	beforeEach(async () => {
		jest.clearAllMocks()

		const module = await Test.createTestingModule({
			providers: [
				ProfileService,
				{ provide: PrismaService, useValue: prisma },
				{ provide: StorageService, useValue: {} }
			]
		}).compile()

		service = module.get(ProfileService)
	})

	it('updates only links of the current user', async () => {
		const input = { title: 'Site', url: 'https://example.com' }

		await service.updateSocialLink(user, 'l1', input)

		expect(prisma.socialLink.update).toHaveBeenCalledWith({
			where: ownLink,
			data: input
		})
	})

	it('removes only links of the current user', async () => {
		await service.removeSocialLink(user, 'l1')

		expect(prisma.socialLink.delete).toHaveBeenCalledWith({
			where: ownLink
		})
	})

	it('reorders only links of the current user', async () => {
		await service.reorderSocialLinks(user, [{ id: 'l1', position: 2 }])

		expect(prisma.socialLink.update).toHaveBeenCalledWith({
			where: ownLink,
			data: { position: 2 }
		})
	})
})
