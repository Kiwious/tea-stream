import { Field, ObjectType } from '@nestjs/graphql'

import { StreamModel } from '@/src/modules/stream/models/stream.model'

import { UserModel } from './user.model'

@ObjectType()
export class ProfileStreamModel extends StreamModel {
	@Field(() => String, { nullable: true })
	serverUrl!: string | null

	@Field(() => String, { nullable: true })
	streamKey!: string | null
}

// Only for the signed-in user's own data
@ObjectType()
export class ProfileModel extends UserModel {
	@Field(() => String)
	email!: string

	@Field(() => Boolean)
	isTotpEnabled!: boolean

	@Field(() => ProfileStreamModel)
	declare stream: ProfileStreamModel
}
