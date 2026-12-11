import { z } from 'zod'

// Sem compilação JIT (new Function): a CSP não precisa de 'unsafe-eval' e a validação segue igual, só sem o atalho.
// Deve ser o PRIMEIRO import de main.tsx: os schemas leem esta opção ao serem criados, no carregamento dos módulos.
z.config({ jitless: true })
