import assert from 'node:assert/strict'
import test from 'node:test'
import { getSkillChecks, parseSkillIssues } from '../src/services/skillChecks.service.ts'

test('only structured annotations are shown, once per skill and problem', () => {
  const issue = { message: 'kampai-skill:generate2dmap:hash' }
  assert.deepEqual(parseSkillIssues([issue, issue, { message: 'unrelated error' },
    { message: 'kampai-skill:../private:hash' }]), [{ id: 'generate2dmap', code: 'hash' }])
})

test('ignore PR results and read failed job details for the reported attempt only', async t => {
  const responses = [
    { workflow_runs: ['pull_request','push'].map((event, id) => ({
      id, event, head_repository: { full_name: 'solamon2525/kampai-school' },
      run_attempt: 2, conclusion: 'failure', head_sha: 'abcdef123456',
    })) },
    { jobs: [
      { id: 7, name: 'clean-install (windows-latest)', conclusion: 'failure', check_run_url: 'https://api.github.com/check-runs/7' },
      { id: 8, name: 'clean-install (ubuntu-latest)', conclusion: 'success' },
    ] },
    [{ message: 'kampai-skill:codeart2d:forge' }],
  ]
  const paths = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.credentials, 'omit')
    paths.push(new URL(url).pathname)
    return Response.json(responses.shift())
  })
  const run = await getSkillChecks(new AbortController().signal)
  assert.match(paths[1], /runs\/1\/attempts\/2\/jobs$/)
  assert.equal(paths.length, 3)
  assert.equal(run.jobs[0].name, 'Windows')
  assert.deepEqual(run.jobs[0].issues, [{ id: 'codeart2d', code: 'forge' }])
  assert.deepEqual(run.jobs[1].issues, [])
})

test('unknown details do not erase the overall result or imply a successful sync', async t => {
  t.mock.method(globalThis, 'fetch', async url => url.includes('/workflows/')
    ? Response.json({ workflow_runs: [{ event: 'schedule', head_repository: { full_name: 'solamon2525/kampai-school' },
      id: 9, run_attempt: 1, head_sha: '12345678', conclusion: 'failure' }] })
    : new Response(null, { status: 403 }))
  const run = await getSkillChecks(new AbortController().signal)
  assert.equal(run.state, 'failure')
  assert.deepEqual(run.jobs, [])
})
