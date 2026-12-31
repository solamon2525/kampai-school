const repo = 'solamon2525/kampai-school';
const api = `https://api.github.com/repos/${repo}`;
export const checksUrl = `https://github.com/${repo}/actions/workflows/verify-skills.yml`;

type Run = {
    id: number;
    run_attempt: number;
    head_sha: string;
    status: string;
    conclusion: string | null;
    updated_at: string;
    event: string;
    head_repository: { full_name: string } | null;
};
type Job = {
    id: number;
    name: string;
    status: string;
    conclusion: string | null;
    check_run_url: string;
    steps: { name: string; conclusion: string | null }[];
};

async function read<T>(path: string, signal: AbortSignal): Promise<T> {
    const result = await fetch(api + path, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
        credentials: 'omit',
    });
    if (!result.ok) {
        throw new Error([403, 429].includes(result.status)
            ? 'GitHub จำกัดการเข้าถึงชั่วคราว โปรดลองใหม่ภายหลัง'
            : 'อ่านผลจาก GitHub ไม่สำเร็จ ลองอีกครั้งหรือเปิดหน้าการตรวจโดยตรง');
    }
    return result.json();
}

export function parseSkillIssues(notes: { message: string }[]) {
    const unique = new Set(notes.map(note => note.message));
    return [...unique].flatMap(message => {
        const match = /^kampai-skill:([a-z0-9-]+):([a-z]+)$/.exec(message);
        return match ? [{ id: match[1], code: match[2] }] : [];
    });
}

export async function getSkillChecks(signal: AbortSignal) {
    const { workflow_runs } = await read<{ workflow_runs: Run[] }>(
        '/actions/workflows/verify-skills.yml/runs?branch=main&per_page=20', signal);
    const run = workflow_runs.find(item =>
        item.head_repository?.full_name === repo && ['push', 'schedule', 'workflow_dispatch'].includes(item.event));
    if (!run) return null;
    const url = `https://github.com/${repo}/actions/runs/${run.id}/attempts/${run.run_attempt}`;
    const result = await read<{ jobs: Job[] }>(
        `/actions/runs/${run.id}/attempts/${run.run_attempt}/jobs`, signal).catch(() => null);
    const jobs = await Promise.all((result?.jobs ?? []).map(async job => {
        const check = job.check_run_url?.match(/\/check-runs\/(\d+)$/)?.[1];
        const notes = check && job.conclusion === 'failure'
            ? await read<{ message: string }[]>(`/check-runs/${check}/annotations?per_page=100`, signal).catch(() => null)
            : [];
        return {
            name: job.name.includes('windows') ? 'Windows' : job.name.includes('ubuntu') ? 'Ubuntu' : job.name,
            state: job.conclusion ?? job.status,
            step: job.steps?.find(step => step.conclusion === 'failure')?.name,
            url: `https://github.com/${repo}/actions/runs/${run.id}/job/${job.id}`,
            issues: parseSkillIssues(notes ?? []),
            incomplete: notes === null,
        };
    }));
    return { state: run.conclusion ?? run.status, sha: run.head_sha.slice(0, 8), updated: run.updated_at, url, jobs };
}
