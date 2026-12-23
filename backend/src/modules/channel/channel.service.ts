import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '@/src/core/prisma/prisma.service'

@Injectable()
export class ChannelService {
	constructor(private readonly prismaService: PrismaService) {}

	public async findRecommended() {
		const [demo, channels] = await Promise.all([
			this.prismaService.user.findUnique({
				where: { username: 'demo', isDeactivated: false },
				include: { stream: true }
			}),
			this.prismaService.user.findMany({
				where: {
					isDeactivated: false,
					username: { not: 'demo' }
				},
				orderBy: {
					followers: {
						_count: 'desc'
					}
				},
				include: {
					stream: true
				},
				take: 7
			})
		])

		return demo ? [demo, ...channels.slice(0, 6)] : channels
	}

	public async findByUsername(username: string) {
		const channel = await this.prismaService.user.findUnique({
			where: {
				username,
				isDeactivated: false
			},
			include: {
				socialLinks: {
					orderBy: {
						position: 'asc'
					}
				},
				stream: {
					include: {
						category: true
					}
				},
				followers: true,
				sponsorshipPlans: true,
				sponsorshipSubscriptions: true
			}
		})

		if (!channel) {
			throw new NotFoundException('Channel not found')
		}

		return channel
	}

	public async findFollowersCountByChannel(channelId: string) {
		const count = await this.prismaService.follow.count({
			where: {
				following: {
					id: channelId
				}
			}
		})

		return count
	}

	public async findSponsorsByChannel(channelId: string) {
		const channel = await this.prismaService.user.findUnique({
			where: {
				id: channelId
			}
		})

		if (!channel) {
			throw new NotFoundException('Channel not found')
		}

		const sponsors =
			await this.prismaService.sponsorshipSubscription.findMany({
				where: {
					channelId: channel.id
				},
				orderBy: {
					createdAt: 'desc'
				},
				include: {
					sponsorshipPlan: true,
					user: true,
					channel: true
				}
			})

		return sponsors
	}
}
