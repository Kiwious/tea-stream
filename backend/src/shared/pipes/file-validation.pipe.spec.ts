import { BadRequestException } from '@nestjs/common'
import { Readable } from 'stream'

import { FileValidationPipe } from './file-validation.pipe'

describe('FileValidationPipe', () => {
	const pipe = new FileValidationPipe()

	const upload = (filename: string, bytes = 1) =>
		({
			filename,
			createReadStream: () => Readable.from([Buffer.alloc(bytes)])
		}) as any

	it('returns a valid image unchanged (also when passed as promise)', async () => {
		const file = upload('Avatar.PNG')
		await expect(pipe.transform(Promise.resolve(file))).resolves.toBe(file)
	})

	it('rejects a missing file', async () => {
		await expect(pipe.transform(undefined as any)).rejects.toThrow(
			'File not loaded'
		)
	})

	it('rejects unsupported file types', async () => {
		await expect(pipe.transform(upload('virus.exe'))).rejects.toThrow(
			'Unsupported file type'
		)
	})

	it('rejects files larger than 10 MB', async () => {
		const tooBig = upload('big.jpg', 10 * 1024 * 1024 + 1)

		await expect(pipe.transform(tooBig)).rejects.toThrow(
			BadRequestException
		)
	})
})
