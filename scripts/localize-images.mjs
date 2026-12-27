// Run once: node scripts/localize-images.mjs
// Saves the stock photos used in the code to public/img as compressed WebP and updates the links.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

await mkdir('public/img', { recursive: true })
for (const name of await readdir('src', { recursive: true })) {
  if (!/\.jsx?$/.test(name)) continue
  let code = await readFile(`src/${name}`, 'utf8')
  for (const url of new Set(code.match(/https:\/\/images\.unsplash\.com\/[^'"`\s)]+/g) || [])) {
    if (url.includes('${')) continue
    const small = new URL(url)
    small.searchParams.set('fm', 'webp')
    small.searchParams.set('q', '70')
    if (Number(small.searchParams.get('w') || 9999) > 1600) small.searchParams.set('w', '1600')
    const res = await fetch(small)
    if (!res.ok) { console.warn('Skipped', url); continue }
    const file = `img/${createHash('md5').update(url).digest('hex').slice(0, 10)}.webp`
    await writeFile(`public/${file}`, Buffer.from(await res.arrayBuffer()))
    code = code.replaceAll(url, `/${file}`)
    console.log('Saved', file)
  }
  await writeFile(`src/${name}`, code)
}
