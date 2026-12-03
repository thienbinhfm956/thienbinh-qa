import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const path = value => fileURLToPath(new URL(value, import.meta.url));
await build({
  entryPoints: [path('./main.jsx')], outfile: path('../public/app.js'),
  nodePaths: [path('./node_modules/')], bundle: true, minify: true,
  jsx: 'automatic', platform:'browser', target:'es2020', legalComments:'eof',
  define: {'process.env.NODE_ENV':'"production"'}
});
