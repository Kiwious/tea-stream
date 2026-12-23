import {
	type CanActivate,
	type ExecutionContext,
	ForbiddenException,
	Injectable,
	UnauthorizedException
} from '@nestjs/common'
import { GqlExecutionContext } from '@nestjs/graphql'
import type { Request } from 'express'
import type { GraphQLResolveInfo } from 'graphql'

import { PrismaService } from '@/src/core/prisma/prisma.service'

const DEMO_USERNAME = 'demo'
const DEMO_MUTATIONS = [
	'logoutUser',
	'followChannel',
	'unfollowChannel',
	'sendChatMessage'
]

@Injectable()
export class GqlAuthGuard implements CanActivate {
	constructor(private readonly prismaService: PrismaService) {}

	public async canActivate(context: ExecutionContext): Promise<boolean> {
		const ctx = GqlExecutionContext.create(context)
		const request = ctx.getContext<{ req: Request }>().req

		if (typeof request.session.userId === 'undefined') {
			throw new UnauthorizedException('Not authorized')
		}

		const user = await this.prismaService.user.findUnique({
			where: { id: request.session.userId }
		})

		if (!user) {
			throw new UnauthorizedException('Not authorized')
		}

		if (user.username === DEMO_USERNAME) {
			const { parentType, fieldName } = ctx.getInfo<GraphQLResolveInfo>()
			const isBlockedMutation =
				parentType.name === 'Mutation' &&
				!DEMO_MUTATIONS.includes(fieldName)

			if (isBlockedMutation || fieldName === 'findSessionsByUser') {
				throw new ForbiddenException(
					'Not available in the demo account'
				)
			}
		}

		request.user = user

		return true
	}
}
