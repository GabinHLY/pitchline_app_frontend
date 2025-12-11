export const formatSeconds = (value: number | null | undefined) => {
	if (value === undefined || value === null || Number.isNaN(Number(value))) return '0:00'
	const total = Math.max(0, Math.round(Number(value)))
	const minutes = Math.floor(total / 60)
	const seconds = total % 60
	return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export const parseClockInput = (value: string) => {
	if (!value) return 0
	const clean = value.trim()
	if (/^\d+$/.test(clean)) return Number(clean)

	const [min, sec] = clean.split(':').map(Number)
	if (Number.isNaN(min) || Number.isNaN(sec)) return 0
	return Math.max(0, min * 60 + sec)
}
