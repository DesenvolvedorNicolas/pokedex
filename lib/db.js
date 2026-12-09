import { neon } from '@neondatabase/serverless';

// Conexão criada sob demanda: assim, se DATABASE_URL faltar,
// o erro aparece na requisição (e nos logs) em vez de derrubar a função no import.
let cliente;
export const sql = (...args) => (cliente ??= neon(process.env.DATABASE_URL))(...args);
