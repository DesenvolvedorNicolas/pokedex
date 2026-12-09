import { sql } from '../lib/db.js';
import { POKEDEX_INICIAL, TIPOS } from '../lib/dados.js';

// Cria a tabela no primeiro acesso e já a popula com os 151 Pokémon da 1ª geração.
let pronto;
const prepararBanco = () =>
  (pronto ??= (async () => {
    const [{ existe }] = await sql`SELECT to_regclass('public.pokemons') IS NOT NULL AS existe`;
    if (existe) return;
    await sql`
      CREATE TABLE IF NOT EXISTS pokemons (
        id         SERIAL PRIMARY KEY,
        numero     INTEGER NOT NULL UNIQUE CHECK (numero BETWEEN 1 AND 9999),
        nome       TEXT NOT NULL,
        tipo1      TEXT NOT NULL,
        tipo2      TEXT,
        descricao  TEXT NOT NULL DEFAULT '',
        imagem_url TEXT,
        capturado  BOOLEAN NOT NULL DEFAULT FALSE,
        criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
    await sql`
      INSERT INTO pokemons (numero, nome, tipo1, tipo2)
      SELECT n, nm, a, NULLIF(b, '')
      FROM unnest(
        ${POKEDEX_INICIAL.map(p => p.numero)}::int[],
        ${POKEDEX_INICIAL.map(p => p.nome)}::text[],
        ${POKEDEX_INICIAL.map(p => p.tipo1)}::text[],
        ${POKEDEX_INICIAL.map(p => p.tipo2)}::text[]
      ) AS t(n, nm, a, b)
      ON CONFLICT (numero) DO NOTHING`;
  })().catch(e => { pronto = undefined; throw e; }));

// Valida e normaliza os campos; `base` traz os valores atuais (usado no PATCH).
function validar(corpo, base = {}) {
  const d = { ...base, ...corpo };

  const numero = Number(d.numero);
  if (!Number.isInteger(numero) || numero < 1 || numero > 9999)
    return { erro: 'O número deve ser um inteiro entre 1 e 9999.' };

  const nome = String(d.nome ?? '').trim();
  if (nome.length < 2 || nome.length > 40)
    return { erro: 'O nome deve ter entre 2 e 40 caracteres.' };

  if (!TIPOS.includes(d.tipo1)) return { erro: 'Escolha um tipo principal válido.' };
  const tipo2 = d.tipo2 || null;
  if (tipo2 && (!TIPOS.includes(tipo2) || tipo2 === d.tipo1))
    return { erro: 'O tipo secundário deve ser válido e diferente do principal.' };

  const descricao = String(d.descricao ?? '').trim();
  if (descricao.length > 300) return { erro: 'A descrição pode ter no máximo 300 caracteres.' };

  const imagem_url = String(d.imagem_url ?? '').trim() || null;
  if (imagem_url && (imagem_url.length > 500 || !/^https?:\/\/\S+$/i.test(imagem_url)))
    return { erro: 'A imagem deve ser uma URL http(s) válida.' };

  const capturado = d.capturado ?? false;
  if (typeof capturado !== 'boolean') return { erro: 'O campo capturado deve ser verdadeiro ou falso.' };

  return { dados: { numero, nome, tipo1: d.tipo1, tipo2, descricao, imagem_url, capturado } };
}

export default async function handler(req, res) {
  try {
    await prepararBanco();
    const id = Number(req.query.id);

    if (req.method === 'GET') {
      const lista = await sql`SELECT * FROM pokemons ORDER BY numero ASC`;
      return res.status(200).json(lista);
    }

    if (req.method === 'POST') {
      const { erro, dados } = validar(req.body ?? {});
      if (erro) return res.status(400).json({ erro });
      try {
        const [novo] = await sql`
          INSERT INTO pokemons (numero, nome, tipo1, tipo2, descricao, imagem_url, capturado)
          VALUES (${dados.numero}, ${dados.nome}, ${dados.tipo1}, ${dados.tipo2},
                  ${dados.descricao}, ${dados.imagem_url}, ${dados.capturado})
          RETURNING *`;
        return res.status(201).json(novo);
      } catch (e) {
        if (e.code === '23505')
          return res.status(409).json({ erro: 'Já existe um Pokémon com esse número.' });
        throw e;
      }
    }

    if (req.method === 'PATCH') {
      if (!id) return res.status(400).json({ erro: 'Envie ?id=.' });
      const [atual] = await sql`SELECT * FROM pokemons WHERE id = ${id}`;
      if (!atual) return res.status(404).json({ erro: 'Pokémon não encontrado.' });
      const { erro, dados } = validar(req.body ?? {}, atual);
      if (erro) return res.status(400).json({ erro });
      try {
        const [item] = await sql`
          UPDATE pokemons SET
            numero = ${dados.numero}, nome = ${dados.nome}, tipo1 = ${dados.tipo1},
            tipo2 = ${dados.tipo2}, descricao = ${dados.descricao},
            imagem_url = ${dados.imagem_url}, capturado = ${dados.capturado}
          WHERE id = ${id} RETURNING *`;
        return res.status(200).json(item);
      } catch (e) {
        if (e.code === '23505')
          return res.status(409).json({ erro: 'Já existe um Pokémon com esse número.' });
        throw e;
      }
    }

    if (req.method === 'DELETE') {
      if (!id) return res.status(400).json({ erro: 'Envie ?id=.' });
      await sql`DELETE FROM pokemons WHERE id = ${id}`;
      return res.status(204).end();
    }

    res.setHeader('Allow', 'GET, POST, PATCH, DELETE');
    return res.status(405).json({ erro: 'Método não permitido.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
}
