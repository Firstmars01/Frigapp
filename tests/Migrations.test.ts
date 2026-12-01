/**
 * Fichier : Migrations.test.ts
 * Rôle : tests des migrations SQLite sur une vraie base en mémoire : une base en version 1
 * (recettes existantes) passe en version 2 sans perte, avec 2 personnes par défaut.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { MIGRATIONS } from '@/database/Migrations';

test('la migration 2 garde les recettes et ajoute personnes, temps total et historique', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(MIGRATIONS[0] ?? '');
  db.prepare('INSERT INTO saved_recipes (title, prep_time_minutes, ingredients_json, steps_json, created_at) VALUES (?, ?, ?, ?, ?)')
    .run('Crêpes', 20, '[]', '["Mélanger."]', '2026-01-01');

  db.exec(MIGRATIONS[1] ?? '');

  const recipe = db.prepare('SELECT title, servings, total_time_minutes FROM saved_recipes').get() as Record<string, unknown>;
  assert.deepEqual({ ...recipe }, { title: 'Crêpes', servings: 2, total_time_minutes: null });
  db.prepare('INSERT INTO recipe_history (title, servings, prep_time_minutes, total_time_minutes, urgency_score, ingredients_json, steps_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run('Curry', 4, 30, 1470, 50, '[]', '[]', '2026-11-30');
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM recipe_history').get() as { n: number }).n, 1);
});

test('le nombre de personnes est borné de 1 à 12 par la base', () => {
  const db = new DatabaseSync(':memory:');
  for (const sql of MIGRATIONS) db.exec(sql);
  const insert = db.prepare('INSERT INTO saved_recipes (title, servings, ingredients_json, steps_json, created_at) VALUES (?, ?, ?, ?, ?)');
  assert.throws(() => insert.run('Trop', 13, '[]', '[]', 'x'));
  assert.doesNotThrow(() => insert.run('Ok', 12, '[]', '[]', 'x'));
});

test('migration 2 : un ancien temps de préparation très long devient le temps total', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(MIGRATIONS[0] ?? '');
  const insert = db.prepare('INSERT INTO saved_recipes (title, prep_time_minutes, ingredients_json, steps_json, created_at) VALUES (?, ?, ?, ?, ?)');
  insert.run('Marinade', 1440, '[]', '[]', 'x');
  insert.run('Rapide', 20, '[]', '[]', 'x');
  db.exec(MIGRATIONS[1] ?? '');
  const rows = db.prepare('SELECT title, prep_time_minutes AS prep, total_time_minutes AS total FROM saved_recipes ORDER BY id').all();
  assert.deepEqual(rows.map((row) => ({ ...(row as object) })), [
    { title: 'Marinade', prep: 600, total: 1440 },
    { title: 'Rapide', prep: 20, total: null },
  ]);
});

test('migration 3 : marinade et cuisson ajoutées, ancien historique des générations vidé', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(MIGRATIONS[0] ?? '');
  db.exec(MIGRATIONS[1] ?? '');
  db.prepare('INSERT INTO saved_recipes (title, ingredients_json, steps_json, created_at) VALUES (?, ?, ?, ?)').run('Crêpes', '[]', '[]', 'x');
  db.prepare('INSERT INTO recipe_history (title, ingredients_json, steps_json, created_at) VALUES (?, ?, ?, ?)').run('Générée', '[]', '[]', 'x');
  db.exec(MIGRATIONS[2] ?? '');
  const recipe = db.prepare('SELECT marinade_minutes AS m, cooking_minutes AS c FROM saved_recipes').get() as Record<string, unknown>;
  assert.deepEqual({ ...recipe }, { m: null, c: null });
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM recipe_history').get() as { n: number }).n, 0);
  db.prepare('INSERT INTO recipe_history (title, marinade_minutes, cooking_minutes, ingredients_json, steps_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run('Bœuf', 720, 240, '[]', '[]', 'x');
});
