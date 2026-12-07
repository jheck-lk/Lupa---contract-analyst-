import { test } from "node:test";
import assert from "node:assert/strict";
import { gerarHashSenha, conferirSenha, senhaFraca, novoCodigo, hashCodigo, normalizarEmail, emailValido } from "../src/senha.js";

test("senha: confere a certa e recusa a errada", async () => {
  const h = await gerarHashSenha("minha senha boa");
  assert.match(h, /^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
  assert.equal(await conferirSenha("minha senha boa", h), true);
  assert.equal(await conferirSenha("minha senha ruim", h), false);
  assert.equal(await conferirSenha("x", ""), false);
  assert.notEqual(h, await gerarHashSenha("minha senha boa")); // sal diferente a cada vez
});

test("senha fraca", () => {
  assert.ok(senhaFraca("curta"));
  assert.ok(senhaFraca("12345678"));
  assert.ok(senhaFraca("11111111"));
  assert.equal(senhaFraca("cafe com pao 7"), null);
});

test("e-mail normalizado: uma análise grátis por pessoa", () => {
  assert.equal(normalizarEmail(" Fulano.Silva+lupa@Gmail.com "), "fulanosilva@gmail.com");
  assert.equal(normalizarEmail("f.ulano@googlemail.com"), "fulano@gmail.com");
  assert.equal(normalizarEmail("Joao.Silva+x@empresa.com.br"), "joao.silva+x@empresa.com.br");
  assert.equal(normalizarEmail("sem-arroba"), "");
  assert.ok(emailValido("a@b.com"));
  assert.ok(!emailValido("a@b"));
});

test("códigos de link: o banco guarda só o hash", async () => {
  const c = novoCodigo();
  assert.match(c, /^[0-9a-f]{64}$/);
  assert.notEqual(c, novoCodigo());
  assert.equal(await hashCodigo(c), await hashCodigo(c));
  assert.notEqual(await hashCodigo(c), c);
});
