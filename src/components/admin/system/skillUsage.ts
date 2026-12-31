export type Release = {
    version: string;
    title?: string;
    date: string;
    items: string[];
    skills?: string[];
};

export function resolveUsage(release: Release) {
    if (release.skills) return { ids: [...new Set(release.skills)], source: 'บันทึกโดยผู้พัฒนา' };

    // Accept explicit attribution only. Game abilities, installations and file paths are not usage.
    const ids = new Set<string>();
    for (const line of release.items) {
        for (const match of line.matchAll(/(?:^|\s)(?:ประยุกต์สกิล|นำสกิล|ใช้สกิล)\s+`([a-z0-9][a-z0-9-]*)`|(?:^|\s)ใช้ ([a-z0-9][a-z0-9-]*) skill framework\b/g)) {
            ids.add(match[1] ?? match[2]);
        }
    }
    return { ids: [...ids], source: ids.size ? 'จากคำอธิบายรุ่น' : 'ไม่มีบันทึก' };
}

export function indexUsage(history: Release[]) {
    const releases = history.map((entry, index) => ({
        ...resolveUsage(entry), index, version: entry.version, title: entry.title, date: entry.date,
    }));
    const bySkill = new Map<string, typeof releases>();
    for (const release of releases) {
        for (const id of release.ids) {
            if (!bySkill.has(id)) bySkill.set(id, []);
            bySkill.get(id)!.push(release);
        }
    }
    return { releases, bySkill, recorded: releases.filter(r => r.source !== 'ไม่มีบันทึก').length };
}
