// Run from the project root after npm ci. Only the game entry is bundled.
import { build } from 'vite'
import { gzipSync } from 'node:zlib'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const out = process.argv[2] ?? 'dist/offline'
const text = (file) => readFileSync(file, 'utf8')
const result = await build({
  configFile: false,
  publicDir: false,
  base: './',
  plugins: [
    {
      name: 'local-campus-resources',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/world/load.ts'))
          return code
            .replace("base + name + '.glb'", "globalThis.campusFiles[name+'.glb']")
            .replace("base + file + '.json'", "globalThis.campusFiles[file+'.json']")
        if (id.endsWith('/src/gameplay/ui/Atlas.ts'))
          return code.replace('./ui/campus.png', '${globalThis.campusFiles["campus.png"]}')
      },
    },
  ],
  build: {
    write: false,
    target: 'es2022',
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { input: 'src/main.ts', output: { inlineDynamicImports: true } },
  },
})
const chunks = result.output.filter((i) => i.type === 'chunk')
const css = result.output.find((i) => i.fileName.endsWith('.css')).source
if (
  chunks.length !== 1 ||
  !css ||
  !chunks[0].code.includes('campusFiles') ||
  chunks[0].code.includes('./ui/campus.png')
)
  throw Error('检查资源转换与构建入口')
const assets = {}
for (const name of [
  'campus.glb',
  'collision.glb',
  'landmarks.json',
  'vegetation.json',
  'lights.json',
  'metadata.json',
  'campus.png',
]) {
  const file = name.endsWith('.png') ? 'public/ui/' + name : 'public/assets/campus/' + name
  const raw = readFileSync(file)
  assets[name] = [raw.length, gzipSync(raw, { level: 9 }).toString('base64')]
}
const notices = ['three/LICENSE', 'lil-gui/LICENSE.md', 'stats.js/LICENSE']
  .map((n) => n + '\n' + text('node_modules/' + n))
  .join('\n')
const bootstrap = `globalThis.campusFiles=Object.create(null)
async function unpack(){
 const tag=document.getElementById('campus-data')
 const pack=JSON.parse(tag.textContent)
 tag.remove()
 for(const [name,[length,base64]] of Object.entries(pack)){
   const compressed=Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
   const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))
   const bytes=await new Response(stream).arrayBuffer()
   if(bytes.byteLength!==length)throw Error(name)
   const type=name.endsWith('png')?'image/png':name.endsWith('glb')?'model/gltf-binary':'application/json'
   campusFiles[name]=URL.createObjectURL(new Blob([bytes],{type}))
 }
}
try{await unpack()}catch(err){
 document.querySelector('#loading p').textContent='离线资源解压失败，请重新解压并使用新版 Edge 或 Chrome 打开。'
 throw err
}
`
const html = text('index.html')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace('<script type="module" src="/src/main.ts"></script>', () =>
    [
      '<!-- ' + notices.replaceAll('--', '—') + ' -->',
      '<script type="application/json" id="campus-data">' + JSON.stringify(assets) + '</script>',
      '<script type="module">' +
        bootstrap +
        chunks[0].code.replaceAll('</script', '<\\/script') +
        '</script>',
    ].join('\n'),
  )
mkdirSync(out, { recursive: true })
writeFileSync(join(out, '科大纪行.html'), html)
console.log('HTML bytes', Buffer.byteLength(html))
