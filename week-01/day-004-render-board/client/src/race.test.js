// client/src/race.test.js
import test from 'node:test'
import assert from 'node:assert/strict'

const delay = (ms, value) =>
	new Promise((resolve) => setTimeout(() => resolve(value), ms))

async function runRace(runNumber) {
	let latestReqId = 0
	let state = []

	async function fetchSimulated(promise) {
		const reqId = ++latestReqId
		const data = await promise
		if (reqId !== latestReqId) return { applied: false, reqId }
		state = data
		return { applied: true, reqId }
	}

	// Request #1 is slower (100ms), Request #2 is faster (20ms) -> arrive in reverse order
	const req1 = fetchSimulated(delay(100, [{ id: 1, title: `Stale run ${runNumber}` }]))
	const req2 = fetchSimulated(delay(20, [{ id: 2, title: `Fresh run ${runNumber}` }]))

	const [r1, r2] = await Promise.all([req1, req2])
	assert.equal(r1.applied, false)
	assert.equal(r2.applied, true)
	assert.deepEqual(state, [{ id: 2, title: `Fresh run ${runNumber}` }])
	console.log(
  `Run ${runNumber}: req1.applied=${r1.applied}, req2.applied=${r2.applied}, winner="${state[0].title}"`
)

}

test('newest response wins across 5 repeated out-of-order runs', async () => {
	for (let i = 1; i <= 5; i++) {
		await runRace(i)
	}
})
