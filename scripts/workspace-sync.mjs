import { execFileSync } from 'node:child_process'
const git = (...args) => execFileSync('git', args, { encoding:'utf8' }).trim()
if (git('branch','--show-current') !== 'main' || git('status','--porcelain','--untracked-files=no')) {
  throw Error('ต้องอยู่ main และเก็บงานที่แก้ไฟล์ tracked ก่อนซิงก์')
}
git('fetch','origin','main')
git('merge-base','--is-ancestor','HEAD','FETCH_HEAD')
console.log(git('merge','--ff-only','--no-overwrite-ignore','FETCH_HEAD'))
console.log(git('show','HEAD:docs/development/HANDOFF.md'))
