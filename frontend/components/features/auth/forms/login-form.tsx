'use client'

import { toast } from '@/components/ui/common/toast'
import { useLoginUserMutation } from '@/graphql/generated/output'
import { useApolloClient } from '@apollo/client/react'
import { type LoginFormValues, loginSchema } from '@/schemas/auth/login.schema'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { FormProvider, useForm } from 'react-hook-form'
import { AuthWrapper } from '../auth-wrapper'
import { Input } from '@/components/ui/common/input'
import { Button } from '@/components/ui/common/button'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSlot
} from '@/components/ui/common/input-otp'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { Play } from 'lucide-react'

interface Props {
	isDemo: boolean
}

const DEMO_LOGIN = { login: 'demo', password: 'Demo#12345' }

export function LoginForm({ isDemo }: Props) {
	const t = useTranslations('auth.login')

	const router = useRouter()

	const { auth } = useAuth()
	const client = useApolloClient()

	const [isShowTwoFactor, setIsShowTwoFactor] = useState(false)

	const [loginMutation, { loading: isLoadingLogin }] = useLoginUserMutation({
		onCompleted: async data => {
			if (data.loginUser.message) {
				setIsShowTwoFactor(true)
			} else {
				await client.clearStore()
				auth()
				toast.add({
					type: 'success',
					description: t('successMessage')
				})
				router.replace('/dashboard/settings')
			}
		}
	})

	const form = useForm<LoginFormValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: {
			login: '',
			password: '',
			pin: ''
		}
	})

	const { isValid } = form.formState

	function onSubmit({ password, login, pin }: LoginFormValues) {
		loginMutation({
			variables: {
				data: {
					login,
					password,
					pin: pin || undefined
				}
			}
		})
	}

	useEffect(() => {
		if (!isDemo) return
		onSubmit(DEMO_LOGIN)
	}, [isDemo])

	return (
		<AuthWrapper
			heading={t('heading')}
			backButtonLabel={t('backButtonLabel')}
			backButtonHref='/account/create'
		>
			<FormProvider {...form}>
				<form
					onSubmit={form.handleSubmit(onSubmit)}
					className='grid gap-y-3'
				>
					{isShowTwoFactor ? (
						<InputOTP
							name='pin'
							label={t('pinLabel')}
							description={t('pinDescription')}
							maxLength={6}
							disabled={isLoadingLogin}
							autoFocus
						>
							<InputOTPGroup>
								<InputOTPSlot index={0} autoFocus />
								<InputOTPSlot index={1} />
								<InputOTPSlot index={2} />
								<InputOTPSlot index={3} />
								<InputOTPSlot index={4} />
								<InputOTPSlot index={5} />
							</InputOTPGroup>
						</InputOTP>
					) : (
						<>
							<Input
								name='login'
								label={t('loginLabel')}
								placeholder='johndoe'
								description={t('loginDescription')}
								disabled={isLoadingLogin}
							/>

							<Input
								name='password'
								label={
									<div className='flex w-full items-center justify-between'>
										<div>{t('passwordLabel')}</div>
										<Link
											href='/account/recovery'
											tabIndex={-1}
											className='ml-auto inline-block text-sm'
										>
											{t('forgotPassword')}
										</Link>
									</div>
								}
								placeholder='********'
								description={t('passwordDescription')}
								type='password'
								disabled={isLoadingLogin}
							/>
						</>
					)}

					<Button
						className='mt-2 w-full'
						disabled={!isValid || isLoadingLogin}
						type='submit'
					>
						{t('submitButton')}
					</Button>

					{!isShowTwoFactor && (
						<>
							<div className='text-muted-foreground flex items-center gap-x-3 text-xs'>
								<span className='bg-border h-px flex-1' />
								{t('or')}
								<span className='bg-border h-px flex-1' />
							</div>
							<Button
								type='button'
								variant='outline'
								className='w-full'
								disabled={isLoadingLogin}
								onClick={() => onSubmit(DEMO_LOGIN)}
							>
								<Play className='fill-current' />
								{t('demoButton')}
							</Button>
						</>
					)}
				</form>
			</FormProvider>
		</AuthWrapper>
	)
}
