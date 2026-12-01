import { NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'

import { TransactionStatus } from '@/prisma/generated/enums'
import { PrismaService } from '@/src/core/prisma/prisma.service'

import { LivekitService } from '../libs/livekit/livekit.service'
import { StripeService } from '../libs/stripe/stripe.service'
import { TelegramService } from '../libs/telegram/telegram.service'
import { NotificationService } from '../notification/notification.service'

import { WebhookService } from './webhook.service'

// keep heavy integrations (telegram bot, mailer, livekit sdk) out of the unit test
jest.mock('../libs/livekit/livekit.service', () => ({
	LivekitService: class {}
}))
jest.mock('../libs/stripe/stripe.service', () => ({ StripeService: class {} }))
jest.mock('../libs/telegram/telegram.service', () => ({
	TelegramService: class {}
}))
jest.mock('../notification/notification.service', () => ({
	NotificationService: class {}
}))

describe('WebhookService', () => {
	let service: WebhookService

	const tx = {
		transaction: { updateMany: jest.fn() },
		sponsorshipSubscription: { findUnique: jest.fn(), upsert: jest.fn() }
	}
	const prisma = {
		$transaction: jest.fn(cb => cb(tx)),
		transaction: { updateMany: jest.fn() },
		stream: {
			updateMany: jest.fn(),
			findUnique: jest.fn(),
			update: jest.fn()
		},
		follow: { findMany: jest.fn() },
		chatMessage: { deleteMany: jest.fn() }
	}
	const livekit = { receiver: { receive: jest.fn() } }
	const notifications = {
		createNewSponsorship: jest.fn(),
		createStreamStart: jest.fn()
	}
	const telegram = {
		sendNewSponsorship: jest.fn(),
		sendStreamStart: jest.fn()
	}

	beforeEach(async () => {
		jest.clearAllMocks()

		const module = await Test.createTestingModule({
			providers: [
				WebhookService,
				{ provide: PrismaService, useValue: prisma },
				{ provide: LivekitService, useValue: livekit },
				{ provide: NotificationService, useValue: notifications },
				{ provide: TelegramService, useValue: telegram },
				{ provide: StripeService, useValue: {} },
				{ provide: ConfigService, useValue: {} }
			]
		}).compile()

		service = module.get(WebhookService)
	})

	describe('receiveWebhookStripe', () => {
		const checkoutEvent = (type: string, metadata: object | null) =>
			({
				type,
				data: { object: { id: 'cs_1', metadata } }
			}) as any

		const metadata = { planId: 'p1', userId: 'u1', channelId: 'c1' }

		const subscription = {
			sponsorshipPlan: { id: 'p1' },
			user: { id: 'u1' },
			channel: {
				id: 'c1',
				telegramId: 'tg-c1',
				notificationSettings: {
					siteNotifications: true,
					telegramNotifications: true
				}
			}
		}

		it('rejects a completed checkout with incomplete metadata', async () => {
			await expect(
				service.receiveWebhookStripe(
					checkoutEvent('checkout.session.completed', {
						planId: 'p1'
					})
				)
			).rejects.toThrow(NotFoundException)
			expect(prisma.$transaction).not.toHaveBeenCalled()
		})

		it('marks the pending transaction as paid and notifies the channel', async () => {
			tx.transaction.updateMany.mockResolvedValue({ count: 1 })
			tx.sponsorshipSubscription.findUnique.mockResolvedValue(null)
			tx.sponsorshipSubscription.upsert.mockResolvedValue(subscription)

			await service.receiveWebhookStripe(
				checkoutEvent('checkout.session.completed', metadata)
			)

			expect(tx.transaction.updateMany).toHaveBeenCalledWith({
				where: {
					stripeSubscriptionId: 'cs_1',
					status: TransactionStatus.PENDING
				},
				data: { status: TransactionStatus.SUCCESS }
			})
			expect(notifications.createNewSponsorship).toHaveBeenCalledWith(
				'c1',
				subscription.sponsorshipPlan,
				subscription.user
			)
			expect(telegram.sendNewSponsorship).toHaveBeenCalledWith(
				'tg-c1',
				subscription.sponsorshipPlan,
				subscription.user
			)
		})

		it('ignores a retried webhook (idempotency)', async () => {
			// transaction was already flipped to SUCCESS by the first delivery
			tx.transaction.updateMany.mockResolvedValue({ count: 0 })

			await service.receiveWebhookStripe(
				checkoutEvent('checkout.session.completed', metadata)
			)

			expect(tx.sponsorshipSubscription.upsert).not.toHaveBeenCalled()
			expect(notifications.createNewSponsorship).not.toHaveBeenCalled()
			expect(telegram.sendNewSponsorship).not.toHaveBeenCalled()
		})

		it('extends an existing subscription without notifying again', async () => {
			tx.transaction.updateMany.mockResolvedValue({ count: 1 })
			tx.sponsorshipSubscription.findUnique.mockResolvedValue({
				id: 's1'
			})
			tx.sponsorshipSubscription.upsert.mockResolvedValue(subscription)

			await service.receiveWebhookStripe(
				checkoutEvent('checkout.session.completed', metadata)
			)

			expect(tx.sponsorshipSubscription.upsert).toHaveBeenCalled()
			expect(notifications.createNewSponsorship).not.toHaveBeenCalled()
		})

		it.each([
			['checkout.session.expired', TransactionStatus.EXPIRED],
			['checkout.session.async_payment_failed', TransactionStatus.FAILED]
		])('handles %s', async (type, status) => {
			await service.receiveWebhookStripe(checkoutEvent(type, null))

			expect(prisma.transaction.updateMany).toHaveBeenCalledWith({
				where: { stripeSubscriptionId: 'cs_1' },
				data: { status }
			})
		})
	})

	describe('receiveWebhookLivekit', () => {
		const streamer = { id: 'streamer' }

		it('notifies followers when a stream goes live', async () => {
			livekit.receiver.receive.mockReturnValue({
				event: 'ingress_started',
				ingressInfo: { ingressId: 'in1' }
			})
			prisma.stream.updateMany.mockResolvedValue({ count: 1 })
			prisma.stream.findUnique.mockResolvedValue({ user: streamer })
			prisma.follow.findMany.mockResolvedValue([
				{
					follower: {
						id: 'f1',
						telegramId: 'tg-f1',
						notificationSettings: {
							siteNotifications: true,
							telegramNotifications: true
						}
					}
				},
				{
					follower: {
						id: 'f2',
						telegramId: null,
						notificationSettings: {
							siteNotifications: false,
							telegramNotifications: true
						}
					}
				}
			])

			await service.receiveWebhookLivekit('body', 'auth')

			expect(notifications.createStreamStart).toHaveBeenCalledTimes(1)
			expect(notifications.createStreamStart).toHaveBeenCalledWith(
				'f1',
				streamer
			)
			expect(telegram.sendStreamStart).toHaveBeenCalledTimes(1)
			expect(telegram.sendStreamStart).toHaveBeenCalledWith(
				'tg-f1',
				streamer
			)
		})

		it('does not notify twice when livekit redelivers ingress_started', async () => {
			livekit.receiver.receive.mockReturnValue({
				event: 'ingress_started',
				ingressInfo: { ingressId: 'in1' }
			})
			prisma.stream.updateMany.mockResolvedValue({ count: 0 })

			await service.receiveWebhookLivekit('body', 'auth')

			expect(prisma.follow.findMany).not.toHaveBeenCalled()
			expect(notifications.createStreamStart).not.toHaveBeenCalled()
		})

		it('sets the stream offline and clears chat when ingress ends', async () => {
			livekit.receiver.receive.mockReturnValue({
				event: 'ingress_ended',
				ingressInfo: { ingressId: 'in1' }
			})
			prisma.stream.update.mockResolvedValue({ id: 'stream1' })

			await service.receiveWebhookLivekit('body', 'auth')

			expect(prisma.stream.update).toHaveBeenCalledWith({
				where: { ingressId: 'in1' },
				data: { isLive: false }
			})
			expect(prisma.chatMessage.deleteMany).toHaveBeenCalledWith({
				where: { streamId: 'stream1' }
			})
		})
	})
})
