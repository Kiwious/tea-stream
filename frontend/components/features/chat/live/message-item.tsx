import { FindChatMessagesByStreamQuery } from '@/graphql/generated/output'
import { stringToColor } from '@/utils/color'
import { Crown, FlaskConical, Medal } from 'lucide-react'

interface Props {
	message: FindChatMessagesByStreamQuery['findChatMessagesByStream'][0]
	isSponsor: boolean
	isDemo: boolean
	isOwnerChannel: boolean
}

export function MessageItem({
	message,
	isSponsor,
	isDemo,
	isOwnerChannel
}: Props) {
	const color = stringToColor(message.user.username ?? '')

	const formattedTime = new Date(
		message.createdAt as string
	).toLocaleTimeString([], {
		hour: '2-digit',
		minute: '2-digit'
	})

	return (
		<div className='hover:bg-accent flex gap-2 rounded-md p-2'>
			<p className='text-muted-foreground text-sm'>{formattedTime}</p>
			<div className='flex grow flex-wrap items-baseline gap-1'>
				<p className='truncate text-sm font-semibold'>
					{isSponsor && (
						<Medal className='mr-1 inline size-3.5 align-[-2px]' style={{ color }} />
					)}
					{isDemo && (
						<FlaskConical
							className='mr-1 inline size-3.5 align-[-2px]'
							style={{ color }}
						/>
					)}
					{isOwnerChannel && (
						<Crown className='mr-1 inline size-3.5 align-[-2px]' style={{ color }} />
					)}
					<span
						style={{
							color
						}}
					>
						{message.user.username}
					</span>
				</p>
				<p className='text-sm break-all'>{message.text}</p>
			</div>
		</div>
	)
}
