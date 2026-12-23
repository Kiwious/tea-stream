import { Test } from '@nestjs/testing'

import { PrismaService } from '@/src/core/prisma/prisma.service'

import { MailService } from '../libs/mail/mail.service'
import { StorageService } from '../libs/storage/storage.service'
import { TelegramService } from '../libs/telegram/telegram.service'
import { NotificationService } from '../notification/notification.service'

import { CronService } from './cron.service'

jest.mock('../libs/mail/mail.service', () => ({ MailService: class {} }))
jest.mock('../libs/storage/storage.service', () => ({
	StorageService: class {}
}))
jest.mock('../libs/telegram/telegram.service', () => ({
	TelegramService: class {}
}))
jest.mock('../notification/notification.service', () => ({
	NotificationService: class {}
}))

describe('CronService', () => {
	afterEach(() => jest.useRealTimers())

	it('only deletes accounts deactivated at least seven days ago', async () => {
		// a Saturday the 1st: weekday and day of month differ
		jest.useFakeTimers({
			now: new Date(2026, 7, 1),
			doNotFake: ['nextTick', 'setImmediate']
		})

		const user = {
			findMany: jest.fn().mockResolvedValue([]),
			deleteMany: jest.fn()
		}

		const module = await Test.createTestingModule({
			providers: [
				CronService,
				{ provide: PrismaService, useValue: { user } },
				{ provide: MailService, useValue: {} },
				{ provide: StorageService, useValue: {} },
				{ provide: TelegramService, useValue: {} },
				{ provide: NotificationService, useValue: {} }
			]
		}).compile()

		await module.get(CronService).deleteDeactivatedAccounts()

		expect(user.deleteMany).toHaveBeenCalledWith({
			where: {
				isDeactivated: true,
				deactivatedAt: { lte: new Date(2026, 6, 25) }
			}
		})
	})
})
