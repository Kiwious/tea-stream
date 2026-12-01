import { Readable } from 'stream'

import { validateFileFormat, validateFileSize } from './file.util'

describe('validateFileFormat', () => {
	const allowed = ['jpg', 'png']

	it('accepts an allowed extension', () => {
		expect(validateFileFormat('avatar.png', allowed)).toBe(true)
	})

	it('rejects a disallowed extension', () => {
		expect(validateFileFormat('script.exe', allowed)).toBe(false)
	})

	it('checks only the last extension', () => {
		expect(validateFileFormat('evil.png.exe', allowed)).toBe(false)
		expect(validateFileFormat('archive.tar.png', allowed)).toBe(true)
	})

	it('rejects a file without extension', () => {
		expect(validateFileFormat('png', ['jpg'])).toBe(false)
	})
})

describe('validateFileSize', () => {
	const streamOf = (bytes: number) =>
		Readable.from([Buffer.alloc(bytes)]) as any

	it('resolves true when size is within the limit', async () => {
		await expect(validateFileSize(streamOf(10), 10)).resolves.toBe(true)
	})

	it('resolves false when size exceeds the limit', async () => {
		await expect(validateFileSize(streamOf(11), 10)).resolves.toBe(false)
	})

	it('rejects when the stream errors', async () => {
		const stream = new Readable({
			read() {
				this.destroy(new Error('disk failure'))
			}
		}) as any

		await expect(validateFileSize(stream, 10)).rejects.toThrow(
			'disk failure'
		)
	})
})
