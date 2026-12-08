import assert from "node:assert/strict";
import { test } from "node:test";
import { lerCelular, lerDinheiro, lerNome, lerTelefone } from "../src/lib/formato.ts";
import { mascarar } from "../src/lib/mascaras.ts";
import { crc16, gerarPix, normalizarChave } from "../src/lib/pix.ts";
import { agora, dataValida, gerarHorarios, somarDias } from "../src/lib/tempo.ts";

test("CRC16 do Pix bate com o valor de referência do algoritmo", () => {
  assert.equal(crc16("123456789"), "29B1");
});

test("código Pix leva chave, valor, nome sem acento e CRC no final", () => {
  const pix = gerarPix({ chave: "+5511912345678", nome: "João da Silva", cidade: "São Paulo", centavos: 3550 });
  assert.ok(pix.startsWith("000201"));
  assert.ok(pix.includes("br.gov.bcb.pix0114+5511912345678"));
  assert.ok(pix.includes("540535.50"));
  assert.ok(pix.includes("5913JOAO DA SILVA"));
  assert.ok(pix.includes("6009SAO PAULO"));
  assert.equal(pix.slice(-4), crc16(pix.slice(0, -4)));
});

test("chave Pix é ajustada conforme o tipo", () => {
  assert.equal(normalizarChave("celular", "(11) 91234-5678"), "+5511912345678");
  assert.equal(normalizarChave("celular", "+55 11 91234-5678"), "+5511912345678");
  assert.equal(normalizarChave("cpf", "123.456.789-09"), "12345678909");
  assert.equal(normalizarChave("cpf", "123"), null);
  assert.equal(normalizarChave("email", "sem-arroba"), null);
});

test("CPF e CNPJ com dígito verificador errado são recusados", () => {
  assert.equal(normalizarChave("cpf", "123.456.789-00"), null);
  assert.equal(normalizarChave("cpf", "111.111.111-11"), null);
  assert.equal(normalizarChave("cnpj", "11.222.333/0001-81"), "11222333000181");
  assert.equal(normalizarChave("cnpj", "11.222.333/0001-80"), null);
  assert.equal(normalizarChave("cnpj", "12.ABC.345/01DE-35"), "12ABC34501DE35");
});

test("máscaras descartam o que não cabe no campo", () => {
  assert.equal(mascarar("celular", "abc11912345678999"), "(11) 91234-5678");
  assert.equal(mascarar("celular", "+55 11 91234-5678"), "(11) 91234-5678");
  assert.equal(mascarar("celular", "55991234567"), "(55) 99123-4567");
  assert.equal(mascarar("celular", "11"), "(11");
  assert.equal(mascarar("telefone", "1134567890"), "(11) 3456-7890");
  assert.equal(mascarar("nome", "  João123  d'Ávila!@"), "João d'Ávila");
  assert.equal(mascarar("dinheiro", "35a00"), "35,00");
  assert.equal(mascarar("dinheiro", "abc"), "");
  assert.equal(mascarar("inteiro", "-3e.0"), "30");
  assert.equal(mascarar("cpf", "12345678909999"), "123.456.789-09");
  assert.equal(mascarar("cnpj", "11222333000181xx"), "11.222.333/0001-81");
  assert.equal(mascarar("aleatoria", "123E4567E89B12D3A456426614174000zz"), "123e4567-e89b-12d3-a456-426614174000");
});

test("servidor recusa nome e celular inválidos", () => {
  assert.equal(lerNome("  Maria   José "), "Maria José");
  assert.equal(lerNome("123"), null);
  assert.equal(lerNome("a"), null);
  assert.equal(lerCelular("(11) 91234-5678"), "11912345678");
  assert.equal(lerCelular("(11) 3456-7890"), null);
  assert.equal(lerCelular("(01) 91234-5678"), null);
  assert.equal(lerCelular("11 9abc 91234-5678"), null);
  assert.equal(lerCelular("119123456789"), null);
});

test("horários respeitam o intervalo e terminam até o fim do expediente", () => {
  assert.deepEqual(gerarHorarios(540, 1080, 120), [540, 660, 780, 900]);
  assert.equal(gerarHorarios(540, 1140, 60).length, 10);
  assert.deepEqual(gerarHorarios(540, 570, 60), []);
});

test("data e hora seguem o fuso de São Paulo, não o do servidor", () => {
  assert.deepEqual(agora(new Date("2026-12-08T01:30:00Z")), { data: "2026-12-07", minuto: 22 * 60 + 30 });
  assert.equal(somarDias("2026-12-31", 1), "2027-01-01");
  assert.equal(dataValida("2026-02-30"), false);
});

test("lê preço e telefone digitados", () => {
  assert.equal(lerDinheiro("35"), 3500);
  assert.equal(lerDinheiro("R$ 1.200,50"), 120050);
  assert.equal(lerDinheiro("abc"), null);
  assert.equal(lerTelefone("+55 (11) 91234-5678"), "11912345678");
  assert.equal(lerTelefone("1234"), null);
});
