import { Markup } from 'telegraf'

export const BUTTONS = {
	authSuccess: Markup.inlineKeyboard([
		[
			Markup.button.callback('📜 My followings', 'follows'),
			Markup.button.callback('👤 View profile', 'me')
		],
		[Markup.button.url('🌐 Go to website', 'https://tea-stream.de')]
	]),
	profile: Markup.inlineKeyboard([
		Markup.button.url(
			'⚙️ Account settings',
			'https://tea-stream.de/dashboard/settings'
		)
	])
}
