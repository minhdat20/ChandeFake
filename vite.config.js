import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function chandeStaticMpaPlugins() {
  const pageMap = {
    '/': 'index.html',
    '/index': 'index.html',
    '/index.html': 'index.html',
    '/about': 'about.html',
    '/about.html': 'about.html',
    '/gallery': 'gallery.html',
    '/gallery.html': 'gallery.html'
  };

  function attachCleanUrlMiddleware(middlewares, isDev) {
    middlewares.use((req, res, next) => {
      if (!req.url) return next();
      const [pathname, query = ''] = req.url.split('?');
      const qs = query ? `?${query}` : '';

      if (pathname === '/about/' || pathname === '/gallery/') {
        res.statusCode = 302;
        res.setHeader('Location', pathname.slice(0, -1) + qs);
        res.end();
        return;
      }

      const htmlFile = pageMap[pathname];
      if (!htmlFile) return next();

      if (isDev) {
        const fullPath = path.join(__dirname, htmlFile);
        if (!fs.existsSync(fullPath)) return next();
        let html = fs.readFileSync(fullPath, 'utf8');
        if (!html.includes('/@vite/client')) {
          html = html.replace('</head>', '  <script type="module" src="/@vite/client"></script>\n</head>');
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(html);
        return;
      }

      req.url = `/${htmlFile}${qs}`;
      next();
    });
  }

  const savedTags = new Map();
  let seq = 0;

  const restoreTokens = (html) =>
    html.replace(/<!--CHANDE_STATIC_(\d+)-->/g, (full) => savedTags.get(full) || full);

  return [
    {
      name: 'chande-static-mpa-pre',
      enforce: 'pre',
      configureServer(server) {
        attachCleanUrlMiddleware(server.middlewares, true);
      },
      configurePreviewServer(server) {
        attachCleanUrlMiddleware(server.middlewares, false);
      },
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return html.replace(
            /<(?:link\b[^>]*href=["'](?:\.?\/)?assets\/[^"']+["'][^>]*|script\b[^>]*src=["'](?:\.?\/)?assets\/[^"']+["'][^>]*><\/script)>/gi,
            (match) => {
              const token = `<!--CHANDE_STATIC_${++seq}-->`;
              savedTags.set(token, match);
              return token;
            }
          );
        }
      }
    },
    {
      name: 'chande-static-mpa-post',
      enforce: 'post',
      generateBundle(_, bundle) {
        for (const item of Object.values(bundle)) {
          if (item.type === 'asset' && typeof item.source === 'string' && item.fileName.endsWith('.html')) {
            item.source = restoreTokens(item.source);
          }
        }
      },
      writeBundle(options) {
        const outDir = options.dir || path.resolve(__dirname, 'dist');
        for (const htmlFile of ['index.html', 'about.html', 'gallery.html']) {
          const fp = path.join(outDir, htmlFile);
          if (!fs.existsSync(fp)) continue;
          const cur = fs.readFileSync(fp, 'utf8');
          if (cur.includes('<!--CHANDE_STATIC_')) {
            fs.writeFileSync(fp, restoreTokens(cur), 'utf8');
          }
        }
      }
    }
  ];
}

export default defineConfig({
  appType: 'mpa',
  optimizeDeps: {
    entries: []
  },
  plugins: chandeStaticMpaPlugins(),
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        about: path.resolve(__dirname, 'about.html'),
        gallery: path.resolve(__dirname, 'gallery.html')
      }
    }
  }
});
