import fs from 'node:fs'
import ts from 'typescript'

const file = 'src/components/admin/system/SystemOverview.tsx'
const source = fs.readFileSync(file, 'utf8')
const [version, ...names] = process.argv.slice(2).filter(arg => arg !== '--')
const registry = JSON.parse(fs.readFileSync('tooling/skills-registry.json'))
const ids = names.length === 1 && names[0] === '--none' ? [] : [...new Set(names)]
if (!version || !names.length || ids.some(id => !Object.hasOwn(registry.skills, id))) {
  throw Error('pnpm skills:record <version> <registered-id ... | --none>')
}

const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
const history = ast.statements.filter(ts.isVariableStatement)
  .flatMap(s => [...s.declarationList.declarations])
  .find(d => d.name.getText() === 'versionHistory')?.initializer
const latest = history?.elements?.[0]
const property = name => latest?.properties?.find(p => p.name?.getText() === name)
const versionField = property('version')
if (versionField?.initializer?.text !== version) throw Error('ระบุเลขรุ่นล่าสุดให้ตรงกับ versionHistory')
const existing = property('skills')?.initializer
if (existing && (!ts.isArrayLiteralExpression(existing) || !existing.elements.every(ts.isStringLiteral))) {
  throw Error('ตรวจ skills เดิมก่อนบันทึก')
}
const previous = existing?.elements.map(el => el.text) ?? []
if (existing && Boolean(previous.length) !== Boolean(ids.length)) throw Error('สถานะขัดกับข้อมูลเดิม')
const value = JSON.stringify([...new Set([...previous, ...ids])])
const start = existing?.getStart() ?? versionField.getStart()
const end = existing?.getEnd() ?? start
const insert = existing ? value : 'skills: ' + value + ',' + (source.includes('\r\n') ? '\r\n' : '\n') + '        '
const result = source.slice(0, start) + insert + source.slice(end)
if (result !== source) fs.writeFileSync(file, result)
console.log(version, value)
