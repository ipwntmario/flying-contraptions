import { readFileSync, writeFileSync } from 'node:fs'
const read = (file) => readFileSync('dist/' + file, 'utf8')
const inline = read('index.html')
  .replace(
    /<script type="module" crossorigin src="\/([^"]+)"><\/script>/,
    (_, path) =>
      '<script type="module">' + read(path).replace(/<\/script/gi, '<\\/script') + '</script>',
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="\/([^"]+)">/,
    (_, path) =>
      '<style>' +
      read(path).replace(
        /url\(\/?(assets\/[^)]+\.woff2)\)/g,
        (_, file) =>
          'url(data:font/woff2;base64,' + readFileSync('dist/' + file).toString('base64') + ')',
      ) +
      '</style>',
  )
if (inline.includes('src="/assets/') || inline.includes('url(/assets/')) throw Error('Unbundled assets')
// qrcode-generator and three share the MIT license.
const notices =
  'qrcode-generator · Copyright (c) 2009 Kazuhiko Arase · MIT\n' +
  ['three', 'lucide', '@fontsource/barlow', '@fontsource/barlow-condensed', '@fontsource/ibm-plex-mono']
    .map((name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
    .join('\n')
writeFileSync(
  'dist/Flying-Contraptions.html',
  inline + '\n<!--\n' + notices.replaceAll('--', '–') + '\n-->',
)
