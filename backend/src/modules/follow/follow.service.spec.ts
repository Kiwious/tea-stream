import { ConflictException, NotFoundException } from '@nestjs/common'
import { Test } from '@nestjs/testing'

import { PrismaService } from '@/src/core/prisma/prisma.service'

import { TelegramService } from '../libs/telegram/telegram.service'
import { NotificationService } from '../notification/notification.service'

import { FollowService } from './follow.service'

describe('FollowService', () => {
	let service: FollowService

	const prisma = {
		user: { findUnique: jest.fn() },
		follow: {
			findFirst: jest.fn(),
			create: jest.fn(),
			delete: jest.fn()
		}
	}
	const notificationService = { createNewFollowing: jest.fn() }
	const telegramService = { sendNewFollowing: jest.fn() }

	const me = { id: 'me' } as any
	const channel = { id: 'channel' }

	beforeEach(async () => {
		jest.clearAllMocks()

		const module = await Test.createTestingModule({
			providers: [
				FollowService,
				{ provide: PrismaService, useValue: prisma },
				{ provide: NotificationService, useValue: notificationService },
				{ provide: TelegramService, useValue: telegramService }
			]
		}).compile()

		service = module.get(FollowService)
	})

	describe('follow', () => {
		it('throws when the channel does not exist', async () => {
			prisma.user.findUnique.mockResolvedValue(null)

			await expect(service.follow(me, 'x')).rejects.toThrow(
				NotFoundException
			)
		})

		it('prevents following yourself', async () => {
			prisma.user.findUnique.mockResolvedValue(me)

			await expect(service.follow(me, me.id)).rejects.toThrow(
				"Can't follow yourself"
			)
		})

		it('prevents following a channel twice', async () => {
			prisma.user.findUnique.mockResolvedValue(channel)
			prisma.follow.findFirst.mockResolvedValue({ id: 'f1' })

			await expect(service.follow(me, channel.id)).rejects.toThrow(
				ConflictException
			)
			expect(prisma.follow.create).not.toHaveBeenCalled()
		})

		it('creates the follow and notifies via site and telegram', async () => {
			prisma.user.findUnique.mockResolvedValue(channel)
			prisma.follow.findFirst.mockResolvedValue(null)
			prisma.follow.create.mockResolvedValue({
				follower: me,
				following: {
					id: channel.id,
					telegramId: 'tg-1',
					notificationSettings: {
						siteNotifications: true,
						telegramNotifications: true
					}
				}
			})

			await expect(service.follow(me, channel.id)).resolves.toBe(true)
			expect(prisma.follow.create).toHaveBeenCalledWith(
				expect.objectContaining({
					data: { followerId: me.id, followingId: channel.id }
				})
			)
			expect(notificationService.createNewFollowing).toHaveBeenCalledWith(
				channel.id,
				me
			)
			expect(telegramService.sendNewFollowing).toHaveBeenCalledWith(
				'tg-1',
				me
			)
		})

		it('respects disabled notification settings', async () => {
			prisma.user.findUnique.mockResolvedValue(channel)
			prisma.follow.findFirst.mockResolvedValue(null)
			prisma.follow.create.mockResolvedValue({
				follower: me,
				following: {
					id: channel.id,
					telegramId: 'tg-1',
					notificationSettings: {
						siteNotifications: false,
						telegramNotifications: false
					}
				}
			})

			await service.follow(me, channel.id)

			expect(
				notificationService.createNewFollowing
			).not.toHaveBeenCalled()
			expect(telegramService.sendNewFollowing).not.toHaveBeenCalled()
		})
	})

	describe('unfollow', () => {
		it('throws when not following the channel', async () => {
			prisma.user.findUnique.mockResolvedValue(channel)
			prisma.follow.findFirst.mockResolvedValue(null)

			await expect(service.unfollow(me, channel.id)).rejects.toThrow(
				'You are not following this channel'
			)
		})

		it('deletes the existing follow', async () => {
			prisma.user.findUnique.mockResolvedValue(channel)
			prisma.follow.findFirst.mockResolvedValue({ id: 'f1' })

			await expect(service.unfollow(me, channel.id)).resolves.toBe(true)
			expect(prisma.follow.delete).toHaveBeenCalledWith({
				where: { id: 'f1', followerId: me.id, followingId: channel.id }
			})
		})
	})
})
