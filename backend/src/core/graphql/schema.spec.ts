import { NestFactory } from '@nestjs/core'
import {
	GraphQLSchemaBuilderModule,
	GraphQLSchemaFactory
} from '@nestjs/graphql'
import { type GraphQLSchema, isObjectType } from 'graphql'

import { AccountResolver } from '@/src/modules/auth/account/account.resolver'
import { ChannelResolver } from '@/src/modules/channel/channel.resolver'

// Jest does not resolve the .tsx mail templates, and the schema does not need them
jest.mock('@/src/modules/libs/mail/mail.service', () => ({
	MailService: class {}
}))

let schema: GraphQLSchema

beforeAll(async () => {
	const app = await NestFactory.createApplicationContext(
		GraphQLSchemaBuilderModule,
		{ logger: ['error'] }
	)
	schema = await app
		.get(GraphQLSchemaFactory)
		.create([AccountResolver, ChannelResolver])
	await app.close()
})

const typesWithField = (field: string) =>
	Object.values(schema.getTypeMap())
		.filter(type => isObjectType(type) && field in type.getFields())
		.map(type => type.name)

describe('GraphQL schema', () => {
	it.each(['password', 'totpSecret', 'telegramId', 'ingressId'])(
		'never exposes %s',
		field => {
			expect(typesWithField(field)).toEqual([])
		}
	)

	it.each([
		['email', 'ProfileModel'],
		['isTotpEnabled', 'ProfileModel'],
		['streamKey', 'ProfileStreamModel'],
		['serverUrl', 'ProfileStreamModel']
	])('exposes %s only on %s', (field, model) => {
		expect(typesWithField(field)).toEqual([model])
	})

	it.each(['ProfileModel', 'ProfileStreamModel'])(
		'returns %s only from the own profile',
		model => {
			const referencedBy = Object.values(schema.getTypeMap())
				.filter(isObjectType)
				.flatMap(type =>
					Object.values(type.getFields())
						.filter(
							field =>
								String(field.type).replace(/[[\]!]/g, '') ===
								model
						)
						.map(field => `${type.name}.${field.name}`)
				)

			expect(referencedBy).toEqual([
				model === 'ProfileModel'
					? 'Query.findProfile'
					: 'ProfileModel.stream'
			])
		}
	)
})
