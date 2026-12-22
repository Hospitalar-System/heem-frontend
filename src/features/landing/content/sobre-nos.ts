import { Activity, ClipboardCheck, QrCode, TriangleAlert, type LucideIcon } from 'lucide-react'
import fotoLeonardo from '../assets/leonardo-schmidt-borges.webp'
import fotoPedro from '../assets/pedro-costa-widholzer.webp'

export interface EtapaFluxo {
  icone: LucideIcon
  titulo: string
  texto: string
}

export interface PessoaProjeto {
  nome: string
  foto: string
  fotoLargura: number
  fotoAltura: number
  descricaoFoto: string
  fotoPosicao?: string
  atuacao: string
  resumo: string
  especialidades: string[]
  linkedin: string
}

export const etapasFluxo: EtapaFluxo[] = [
  { icone: QrCode, titulo: 'Equipamentos', texto: 'Ativos e seu contexto técnico.' },
  { icone: TriangleAlert, titulo: 'Chamados', texto: 'Ocorrências registradas e priorizadas.' },
  { icone: ClipboardCheck, titulo: 'Manutenção', texto: 'Ordens de trabalho e checklists.' },
  { icone: Activity, titulo: 'Indicadores', texto: 'Informação para acompanhar a operação.' },
]

export const pessoasProjeto: PessoaProjeto[] = [
  {
    nome: 'Pedro Costa Widholzer',
    foto: fotoPedro,
    fotoLargura: 1000,
    fotoAltura: 1261,
    descricaoFoto: 'Pedro Costa Widholzer, cofundador do HEEM',
    fotoPosicao: 'center 58%',
    atuacao: 'Founder & CEO',
    resumo: 'Trabalha na estrutura dos serviços e APIs que conectam as regras do produto aos dados da operação.',
    especialidades: ['Java', 'Spring Boot', 'APIs REST'],
    linkedin: 'https://www.linkedin.com/in/pedro-costa-widholzer-0b4b90242/',
  },
  {
    nome: 'Leonardo Schmidt Borges',
    foto: fotoLeonardo,
    fotoLargura: 1000,
    fotoAltura: 1092,
    descricaoFoto: 'Leonardo Schmidt Borges, cofundador do HEEM',
    atuacao: 'Founder & CEO',
    resumo: 'Transforma necessidades do produto em interfaces web claras, consistentes e fáceis de usar.',
    especialidades: ['React', 'JavaScript', 'HTML', 'CSS'],
    linkedin: 'https://www.linkedin.com/in/leonardo-schmidt-borges-3680b8118/',
  },
]
