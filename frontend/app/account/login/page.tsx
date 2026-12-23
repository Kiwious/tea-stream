import { LoginForm } from '@/components/features/auth/forms/login-form'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations('auth.login')

	return {
		title: t('heading')
	}
}

export default async function LoginPage({
	searchParams
}: {
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
	const { demo } = await searchParams

	return <LoginForm isDemo={demo !== undefined} />
}
