const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '../unpackage/dist/build/web')
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' }
const port = Number(process.argv[2] || 4173)
if (!fs.existsSync(path.join(root, 'index.html'))) {
  console.error('请先使用 HBuilderX 发行 Web 版本。')
  process.exitCode = 1
} else {
  http.createServer((request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
      const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname))
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        response.writeHead(404).end()
        return
      }
      response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' })
      fs.createReadStream(file).pipe(response)
    } catch {
      response.writeHead(400).end()
    }
  }).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port))
}

