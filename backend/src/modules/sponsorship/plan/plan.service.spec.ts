import { NotFoundException } from '@nestjs/common'
import { Test } from '@nestjs/testing'

import { PrismaService } from '@/src/core/prisma/prisma.service'

import { StripeService } from '../../libs/stripe/stripe.service'

import { PlanService } from './plan.service'

jest.mock('../../libs/stripe/stripe.service', () => ({
	StripeService: class {}
}))

describe('PlanService', () => {
	let service: PlanService

	const plan = {
		id: 'p1',
		channelId: 'owner',
		stripePlanId: 'stripe-plan',
		stripeProductId: 'stripe-product'
	}

	const prisma = {
		sponsorshipPlan: {
			findFirst: jest.fn(
				({ where }: { where: { id: string; channelId: string } }) =>
					Promise.resolve(
						where.id === plan.id &&
							where.channelId === plan.channelId
							? plan
							: null
					)
			),
			delete: jest.fn()
		}
	}
	const stripe = { plans: { del: jest.fn() }, products: { del: jest.fn() } }

	beforeEach(async () => {
		jest.clearAllMocks()

		const module = await Test.createTestingModule({
			providers: [
				PlanService,
				{ provide: PrismaService, useValue: prisma },
				{ provide: StripeService, useValue: stripe }
			]
		}).compile()

		service = module.get(PlanService)
	})

	it('does not remove a plan of another channel', async () => {
		await expect(
			service.remove({ id: 'stranger' } as any, 'p1')
		).rejects.toThrow(NotFoundException)

		expect(stripe.plans.del).not.toHaveBeenCalled()
		expect(stripe.products.del).not.toHaveBeenCalled()
		expect(prisma.sponsorshipPlan.delete).not.toHaveBeenCalled()
	})

	it('removes an own plan from Stripe and the database', async () => {
		await expect(
			service.remove({ id: 'owner' } as any, 'p1')
		).resolves.toBe(true)

		expect(stripe.plans.del).toHaveBeenCalledWith('stripe-plan')
		expect(stripe.products.del).toHaveBeenCalledWith('stripe-product')
		expect(prisma.sponsorshipPlan.delete).toHaveBeenCalledWith({
			where: { id: 'p1' }
		})
	})
})
