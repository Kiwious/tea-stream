import { LogoImage } from '@/components/images/logo-image'
import { useTranslations } from 'next-intl'

export function DemoStream() {
	const t = useTranslations('stream.video')

	return (
		<div className='relative flex size-full flex-col items-center justify-center overflow-hidden rounded-lg bg-neutral-950'>
			<div className='bg-primary/25 absolute size-1/2 rounded-full blur-3xl' />
			<div className='motion-safe:animate-[spin_8s_linear_infinite] relative [&_svg]:size-16 sm:[&_svg]:size-36'>
				<LogoImage />
			</div>
			<p className='relative mt-4 text-lg font-semibold text-white sm:mt-8'>
				{t('demo')}
			</p>
		</div>
	)
}
