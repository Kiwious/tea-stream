import { Field, ID, ObjectType } from '@nestjs/graphql'

import type { User } from '@/prisma/generated/browser'
import { FollowModel } from '@/src/modules/follow/models/follow.model'
import { NotificationSettingsModel } from '@/src/modules/notification/models/notification-settings.model'
import { NotificationModel } from '@/src/modules/notification/models/notification.model'
import { PlanModel } from '@/src/modules/sponsorship/plan/models/plan.model'
import { SubscriptionModel } from '@/src/modules/sponsorship/subscription/models/subscription.model'
import { StreamModel } from '@/src/modules/stream/models/stream.model'

import { SocialLinkModel } from '../../profile/models/social-link.model'

@ObjectType()
// Publicly queryable: private fields belong in ProfileModel, secrets in no model
export class UserModel implements Omit<
	User,
	'email' | 'password' | 'telegramId' | 'isTotpEnabled' | 'totpSecret'
> {
	@Field(() => ID)
	id!: string

	@Field(() => String)
	username!: string

	@Field(() => String)
	displayName!: string

	@Field(() => String, { nullable: true })
	avatar!: string | null

	@Field(() => String, { nullable: true })
	bio!: string | null

	@Field(() => Boolean)
	isEmailVerified!: boolean

	@Field(() => Boolean)
	isVerified!: boolean

	@Field(() => Boolean)
	isDeactivated!: boolean

	@Field(() => Date, { nullable: true })
	deactivatedAt!: Date | null

	@Field(() => [SocialLinkModel])
	socialLinks!: SocialLinkModel[]

	@Field(() => [FollowModel])
	followers!: FollowModel[]

	@Field(() => [FollowModel])
	followings!: FollowModel[]

	@Field(() => [PlanModel])
	sponsorshipPlans!: PlanModel[]

	@Field(() => [SubscriptionModel])
	sponsorshipSubscriptions!: SubscriptionModel[]

	@Field(() => StreamModel)
	stream!: StreamModel

	@Field(() => [NotificationModel])
	notifications!: NotificationModel[]

	@Field(() => NotificationSettingsModel)
	notificationSettings!: NotificationSettingsModel

	@Field(() => Date)
	createdAt!: Date

	@Field(() => Date)
	updatedAt!: Date
}
