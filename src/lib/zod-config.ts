// Sem compilação JIT (new Function): a CSP não precisa de 'unsafe-eval' e a validação segue igual, só sem o atalho.
// Deve ser o PRIMEIRO import de main.tsx: os schemas leem esta opção ao serem criados, no carregamento dos módulos.
//
// A configuração do zod é um objeto global (`globalThis.__zod_globalConfig`, o que `z.config()` altera). Gravá-lo direto
// evita importar o zod aqui: a entrada do app (e a landing) não baixam o zod, só as telas com formulário. Se uma versão
// futura mudar essa chave, o teste de zod-config.test.ts falha.
const global = globalThis as { __zod_globalConfig?: Record<string, unknown> }
global.__zod_globalConfig ??= {}
global.__zod_globalConfig.jitless = true
