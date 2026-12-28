// Direct invocation is an explicit request to open the local viewer.
// Importing the launcher, searching, and --dry-run never start a browser.
import {spawn} from 'node:child_process'
import {existsSync, realpathSync} from 'node:fs'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {findModel} from './lookup.mjs'

async function viewerPath() {
  const page = new URL('index.html', import.meta.url)
  if (existsSync(page)) return fileURLToPath(page)
  const factory = new URL('viewer.mjs', import.meta.url)
  if (existsSync(factory)) {
    const {ensureViewer} = await import(factory.href)
    return ensureViewer()
  }
  throw Error('缺少看板。请在源码目录运行 npm ci 和 npm run build，或解压发布页的 loong-model.zip。')
}

export async function launchPlan(argv, platform = process.platform, resolvePage = viewerPath) {
  const dryRun = argv.includes('--dry-run')
  const args = argv.filter(s => s !== '--dry-run')
  if (args.length > 1) throw Error('用法：node open.mjs [模型 ID] [--dry-run]')
  const id = findModel(args[0])?.id
  if (args.length && !id) throw Error('找不到该模型，请用 node lookup.mjs --list 核对 ID。')
  const page = pathToFileURL(await resolvePage())
  if (id) page.hash = 'model=' + id
  const command = {
    darwin: ['open'], win32: ['rundll32.exe', 'url.dll,FileProtocolHandler'], linux: ['xdg-open']
  }[platform]
  if (!command && !dryRun) throw Error('请在本机浏览器中打开 ' + page.href)
  return {dryRun, url: page.href, command}
}

async function main() {
  const {dryRun, url, command} = await launchPlan(process.argv.slice(2))
  if (dryRun) return console.log(url)
  const [file, ...args] = command
  // Some desktop launchers wait for the browser to exit. Catch immediate
  // failures without making an Agent wait for the user to close the tab.
  const child = spawn(file, [...args, url], {stdio:'ignore', windowsHide:true, detached:true})
  const fail = () => {
    console.error('未能调用默认浏览器。请在本机浏览器打开 ' + url)
    process.exitCode = 1
  }
  child.once('error', fail)
  child.once('exit', code => { if (code !== 0) fail() })
  setTimeout(() => child.unref(), 1500).unref()
}

if (import.meta.main ?? (process.argv[1] && existsSync(process.argv[1]) &&
    realpathSync(process.argv[1]) === fileURLToPath(import.meta.url))) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
