import { FindChannelByUsernameQuery } from '@/graphql/generated/output'
import {
	useConnectionState,
	useRemoteParticipant,
	useTracks
} from '@livekit/components-react'
import { ConnectionState, Track } from 'livekit-client'
import { JSX } from 'react/jsx-runtime'
import { OfflineStream } from './offline-stream'
import { LoadingStream } from './loading-stream'
import { StreamPlayer } from './stream-player'
import { Skeleton } from '@/components/ui/common/skeleton'
import { DEMO_USERNAME, DEMO_VIDEO_PATH } from '@/libs/constants/demo.constants'
import { getMediaSource } from '@/utils/get-media-source'

interface Props {
	channel: FindChannelByUsernameQuery['findChannelByUsername']
}

export function StreamVideo({ channel }: Props) {
	const connectionState = useConnectionState()
	const participant = useRemoteParticipant(channel.id)

	const tracks = useTracks([
		Track.Source.Camera,
		Track.Source.Microphone
	]).filter(track => track.participant.identity === channel.id)

	let content: JSX.Element

	if (channel.username === DEMO_USERNAME) {
		content = <StreamPlayer src={getMediaSource(DEMO_VIDEO_PATH)} />
	} else if (!participant && connectionState === ConnectionState.Connected) {
		content = <OfflineStream channel={channel} />
	} else if (!participant || tracks.length === 0) {
		content = <LoadingStream />
	} else {
		content = <StreamPlayer participant={participant} />
	}

	return (
		<div className='group relative mb-6 aspect-video rounded-lg'>
			{content}
		</div>
	)
}

export function StreamVideoSkeleton() {
	return (
		<div className='mb-6 aspect-video'>
			<Skeleton className='size-full rounded-lg' />
		</div>
	)
}
