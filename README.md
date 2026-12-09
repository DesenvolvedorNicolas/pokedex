# Pokédex

Pokédex da 1ª geração (151 Pokémon) para registrar quais você já capturou, com busca, filtros por tipo e situação, cadastro, edição e exclusão.

| Requisito | Como foi atendido |
|---|---|
| URL pública com HTTPS | Deploy na **Vercel** (HTTPS automático) |
| Banco no Neon (PostgreSQL) | `@neondatabase/serverless`; a tabela `pokemons` é criada e populada no primeiro acesso |
| API própria em Node.js | Vercel Function em `api/pokemons.js` (CRUD + validações) |
| Frontend que consome a API | `public/index.html` (HTML/CSS/JS puro, `fetch`) |
| Interface responsiva | CSS Grid com `auto-fill`, filtros que quebram linha, diálogos adaptáveis (testado de 360px a desktop) |

## Estrutura

```
api/pokemons.js   API (GET, POST, PATCH, DELETE)
lib/db.js         conexão com o Neon
lib/dados.js      lista de tipos e os 151 Pokémon iniciais
public/index.html frontend
dev.js            servidor local opcional (sem precisar da CLI da Vercel)
```

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/pokemons` | Lista todos, ordenados por número |
| POST | `/api/pokemons` | Cria `{ numero, nome, tipo1, tipo2?, descricao?, imagem_url?, capturado? }` |
| PATCH | `/api/pokemons?id=1` | Atualiza qualquer campo (ex.: `{ "capturado": true }`) |
| DELETE | `/api/pokemons?id=1` | Remove o Pokémon |

Erros retornam `{ "erro": "mensagem" }` com 400 (validação), 404, 405, 409 (número já existe) ou 500.

## Como publicar

1. **Neon:** crie um projeto em https://neon.tech e copie a connection string (`postgresql://...`).
2. **GitHub:** envie esta pasta para um repositório:
   ```bash
   git init && git add . && git commit -m "Pokédex"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/pokedex.git
   git push -u origin main
   ```
3. **Vercel:** em https://vercel.com/new importe o repositório, adicione a variável de ambiente
   `DATABASE_URL` (a connection string do Neon) e clique em **Deploy**.
4. Acesse `https://SEU-PROJETO.vercel.app`. No primeiro acesso a tabela é criada com os 151 Pokémon.

## Rodar localmente (opcional)

```bash
npm install
cp .env.example .env     # edite com a sua connection string do Neon
npm run dev              # http://localhost:3000
```

## Observações

- As imagens são a arte oficial servida pelo repositório público [PokeAPI/sprites](https://github.com/PokeAPI/sprites), escolhida pelo número do Pokémon. Se a imagem falhar (ou o número for maior que 1025 e sem URL própria), aparece uma Pokébola no lugar.
- Pokémon e seus personagens são marcas da Nintendo/Game Freak/Creatures; este é um projeto educacional sem fins comerciais.
