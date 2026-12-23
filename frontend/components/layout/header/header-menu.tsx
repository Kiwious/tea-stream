'use client'

import { Button } from '@/components/ui/common/button'
import { useAuth } from '@/hooks/useAuth'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { ProfileMenu } from './profile-menu'
import { Play } from 'lucide-react'

export function HeaderMenu() {
	const t = useTranslations('layout.header.headerMenu')

	const { isAuthenticated } = useAuth()

	return (
		<div className='ml-auto flex items-center gap-x-4'>
			{isAuthenticated ? (
				<ProfileMenu />
			) : (
				<>
					<Link href='/account/login'>
						<Button variant='ghost'>{t('login')}</Button>
					</Link>
					<Link href='/account/create'>
						<Button variant='secondary'>{t('register')}</Button>
					</Link>
					<Link href='/account/login?demo=true'>
						<Button className='ring-primary/30 hover:ring-primary/50 ring-4'>
							<Play className='fill-current' />
							{t('demoButton')}
						</Button>
					</Link>
				</>
			)}
		</div>
	)
}
