// Servidor local opcional (npm run dev): serve /public e roda a função /api/pokemons
// sem precisar da CLI da Vercel. Na Vercel este arquivo não é usado.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import handler from './api/pokemons.js';

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), 'public');
const TIPOS_MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const PORTA = process.env.PORT || 3000;

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/api/pokemons') {
    const partes = [];
    for await (const p of req) partes.push(p);
    const texto = Buffer.concat(partes).toString();
    try { req.body = texto ? JSON.parse(texto) : undefined; } catch { req.body = undefined; }
    req.query = Object.fromEntries(url.searchParams);
    res.status = codigo => { res.statusCode = codigo; return res; };
    res.json = obj => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); };
    return handler(req, res);
  }

  const caminho = normalize(url.pathname === '/' ? '/index.html' : url.pathname);
  if (caminho.includes('..')) { res.statusCode = 403; return res.end(); }
  try {
    const arquivo = await readFile(join(PUBLIC, caminho));
    res.setHeader('Content-Type', TIPOS_MIME[extname(caminho)] ?? 'application/octet-stream');
    res.end(arquivo);
  } catch {
    res.statusCode = 404;
    res.end('Não encontrado');
  }
}).listen(PORTA, () => console.log(`Pokédex em http://localhost:${PORTA}`));
