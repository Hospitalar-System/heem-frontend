import { lazy, Suspense, useSyncExternalStore, type PropsWithChildren } from 'react'
import { RedirectToLogin } from './RedirectToLogin'
import { createBrowserRouter, generatePath, Link, Navigate, RouterProvider, useLocation, useParams } from 'react-router-dom'
import { RequireRole } from './RequireRole'
import { getAuthState, subscribeAuthState } from '@/features/auth/session'
import { SessionRestoring } from '@/features/auth/components/SessionRestoring'
import { useAuthRestoring } from '@/features/auth/hooks/useAuthRestoring'
import { SettingsIndexRedirect } from '@/features/settings/components/SettingsIndexRedirect'

// A moldura do painel (barra lateral, notificações, ajuda) só serve às rotas autenticadas: fica fora do pacote inicial,
// que a landing e o login baixam. Quem já tem sessão guardada a carrega logo na abertura (main.tsx).
const RouteContentFallbackPainel = lazy(() => import('@/components/layout/RouteContentFallback').then((module) => ({ default: module.RouteContentFallback })))
function RouteContentFallback() {
  return <Suspense fallback={null}><RouteContentFallbackPainel /></Suspense>
}
const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage').then((module) => ({ default: module.LoginPage })))
const LandingPage = lazy(() => import('@/features/landing/pages/LandingPage').then((module) => ({ default: module.LandingPage })))
const PoliticaPrivacidadePage = lazy(() => import('@/features/landing/pages/PaginasLegais').then((module) => ({ default: module.PoliticaPrivacidadePage })))
const TermosDeUsoPage = lazy(() => import('@/features/landing/pages/PaginasLegais').then((module) => ({ default: module.TermosDeUsoPage })))
// Caminhos repetidos aqui (e não importados do conteúdo) para o texto das páginas de assunto ficar fora do pacote
// inicial; um teste garante que a lista não se afaste de content/assuntos.ts.
const ROTAS_DE_ASSUNTO = ['/gestao-de-equipamentos-hospitalares', '/manutencao-preventiva-hospitalar', '/software-de-engenharia-clinica', '/rdc-509']
const AssuntoPage = lazy(() => import('@/features/landing/pages/AssuntoPage').then((module) => ({ default: module.AssuntoPage })))
const SobreNosPage = lazy(() => import('@/features/landing/pages/SobreNosPage').then((module) => ({ default: module.SobreNosPage })))
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/ForgotPasswordPage').then((module) => ({ default: module.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('@/features/auth/pages/ResetPasswordPage').then((module) => ({ default: module.ResetPasswordPage })))
const DashboardPage = lazy(() => import('@/features/dashboard/pages/DashboardPage').then((module) => ({ default: module.DashboardPage })))
const NotificationsPage = lazy(() => import('@/features/dashboard/pages/NotificationsPage').then((module) => ({ default: module.NotificationsPage })))
const HospitalsPage = lazy(() => import('@/features/assets/pages/HospitalsPage').then((module) => ({ default: module.HospitalsPage })))
const HospitalDetailPage = lazy(() => import('@/features/assets/pages/HospitalDetailPage').then((module) => ({ default: module.HospitalDetailPage })))
const FornecedoresPage = lazy(() => import('@/features/fornecedores/pages/FornecedoresPage').then((module) => ({ default: module.FornecedoresPage })))
const ContratosPage = lazy(() => import('@/features/contratos/pages/ContratosPage').then((module) => ({ default: module.ContratosPage })))
const ContratoDetailPage = lazy(() => import('@/features/contratos/pages/ContratoDetailPage').then((module) => ({ default: module.ContratoDetailPage })))
const FornecedorDetailPage = lazy(() => import('@/features/fornecedores/pages/FornecedorDetailPage').then((module) => ({ default: module.FornecedorDetailPage })))
const CategoriesPage = lazy(() => import('@/features/assets/pages/CategoriesPage').then((module) => ({ default: module.CategoriesPage })))
const UsersPage = lazy(() => import('@/features/tenants-users/pages/UsersPage').then((module) => ({ default: module.UsersPage })))
const ClientsPage = lazy(() => import('@/features/tenants/pages/ClientsPage').then((module) => ({ default: module.ClientsPage })))
const PlatformUsersPage = lazy(() => import('@/features/platform-users/pages/PlatformUsersPage').then((module) => ({ default: module.PlatformUsersPage })))
const AssetsPage = lazy(() => import('@/features/assets/pages/AssetsPage').then((module) => ({ default: module.AssetsPage })))
const EquipmentFormPage = lazy(() => import('@/features/assets/pages/EquipmentFormPage').then((module) => ({ default: module.EquipmentFormPage })))
const EquipmentDetailPage = lazy(() => import('@/features/assets/pages/EquipmentDetailPage').then((module) => ({ default: module.EquipmentDetailPage })))
import { ABA_PADRAO, ROTA_INDICADORES, ROTA_RELATORIOS } from '@/features/dashboard/components/reports-routes'
const ReportsPage = lazy(() => import('@/features/dashboard/pages/ReportsPage').then((module) => ({ default: module.ReportsPage })))
const MinhasExportacoesPage = lazy(() => import('@/features/dashboard/pages/MinhasExportacoesPage').then((module) => ({ default: module.MinhasExportacoesPage })))
const RelatorioPage = lazy(() => import('@/features/dashboard/pages/RelatorioPage').then((module) => ({ default: module.RelatorioPage })))
const RelatoriosPage = lazy(() => import('@/features/dashboard/pages/RelatoriosPage').then((module) => ({ default: module.RelatoriosPage })))
const TicketsPage = lazy(() => import('@/features/maintenance/pages/TicketsPage').then((module) => ({ default: module.TicketsPage })))
const TicketDetailPage = lazy(() => import('@/features/maintenance/pages/TicketDetailPage').then((module) => ({ default: module.TicketDetailPage })))
const WorkOrdersPage = lazy(() => import('@/features/maintenance/pages/WorkOrdersPage').then((module) => ({ default: module.WorkOrdersPage })))
const WorkOrderDetailPage = lazy(() => import('@/features/maintenance/pages/WorkOrderDetailPage').then((module) => ({ default: module.WorkOrderDetailPage })))
const ChecklistsPage = lazy(() => import('@/features/maintenance/pages/ChecklistsPage').then((module) => ({ default: module.ChecklistsPage })))
const QualityWindowPage = lazy(() => import('@/features/settings/pages/QualityWindowPage').then((module) => ({ default: module.QualityWindowPage })))
const SlaPolicyPage = lazy(() => import('@/features/sla-policy/pages/SlaPolicyPage').then((module) => ({ default: module.SlaPolicyPage })))
const BatchImportPage = lazy(() => import('@/features/imports/pages/BatchImportPage').then((module) => ({ default: module.BatchImportPage })))
const VidaUtilPage = lazy(() => import('@/features/vida-util/pages/VidaUtilPage').then((module) => ({ default: module.VidaUtilPage })))
const CompanyProfilePage = lazy(() => import('@/features/settings/pages/CompanyProfilePage').then((module) => ({ default: module.CompanyProfilePage })))
const PreventiveRoutinesPage = lazy(() => import('@/features/maintenance/pages/PreventiveRoutinesPage').then((module) => ({ default: module.PreventiveRoutinesPage })))
const EstoqueVisaoGeralPage = lazy(() => import('@/features/estoque/pages/EstoqueVisaoGeralPage').then((module) => ({ default: module.EstoqueVisaoGeralPage })))
const EstoqueItensPage = lazy(() => import('@/features/estoque/pages/EstoqueItensPage').then((module) => ({ default: module.EstoqueItensPage })))
const EstoqueItemDetailPage = lazy(() => import('@/features/estoque/pages/EstoqueItemDetailPage').then((module) => ({ default: module.EstoqueItemDetailPage })))
const EstoqueLocaisPage = lazy(() => import('@/features/estoque/pages/EstoqueLocaisPage').then((module) => ({ default: module.EstoqueLocaisPage })))
const EstoqueMovimentacoesPage = lazy(() => import('@/features/estoque/pages/EstoqueMovimentacoesPage').then((module) => ({ default: module.EstoqueMovimentacoesPage })))
const EstoqueRetiradasPage = lazy(() => import('@/features/estoque/pages/EstoqueRetiradasPage').then((module) => ({ default: module.EstoqueRetiradasPage })))
const EstoqueContagensPage = lazy(() => import('@/features/estoque/pages/EstoqueContagensPage').then((module) => ({ default: module.EstoqueContagensPage })))
const EstoqueContagemDetailPage = lazy(() => import('@/features/estoque/pages/EstoqueContagemDetailPage').then((module) => ({ default: module.EstoqueContagemDetailPage })))
const CustosPage = lazy(() => import('@/features/custos/pages/CustosPage').then((module) => ({ default: module.CustosPage })))
const NotasFiscaisPage = lazy(() => import('@/features/custos/pages/NotasFiscaisPage').then((module) => ({ default: module.NotasFiscaisPage })))
const NotaFiscalDetailPage = lazy(() => import('@/features/custos/pages/NotaFiscalDetailPage').then((module) => ({ default: module.NotaFiscalDetailPage })))
const PreventiveAgendaPage = lazy(() => import('@/features/maintenance/pages/PreventiveAgendaPage').then((module) => ({ default: module.PreventiveAgendaPage })))
const RequisicoesPage = lazy(() => import('@/features/compras/pages/RequisicoesPage').then((module) => ({ default: module.RequisicoesPage })))
const RequisicaoDetailPage = lazy(() => import('@/features/compras/pages/RequisicaoDetailPage').then((module) => ({ default: module.RequisicaoDetailPage })))
const EstoqueAlertasPage = lazy(() => import('@/features/estoque/pages/EstoqueAlertasPage').then((module) => ({ default: module.EstoqueAlertasPage })))

const PreventiveCampaignsPage = lazy(() => import('@/features/maintenance/pages/PreventiveCampaignsPage').then((module) => ({ default: module.PreventiveCampaignsPage })))
const PreventiveCampaignFormPage = lazy(() => import('@/features/maintenance/pages/PreventiveCampaignFormPage').then((module) => ({ default: module.PreventiveCampaignFormPage })))
const PreventiveCampaignDetailPage = lazy(() => import('@/features/maintenance/pages/PreventiveCampaignDetailPage').then((module) => ({ default: module.PreventiveCampaignDetailPage })))

// eslint-disable-next-line react-refresh/only-export-components -- exportado para os testes de rotas
export const routes = [
  {
    path: '/',
    element: <Suspense fallback={<DashboardRouteLoading />}><LandingPage /></Suspense>,
  },
  { path: '/privacidade', element: <Suspense fallback={<DashboardRouteLoading />}><PoliticaPrivacidadePage /></Suspense> },
  { path: '/termos', element: <Suspense fallback={<DashboardRouteLoading />}><TermosDeUsoPage /></Suspense> },
  { path: '/sobre', element: <Suspense fallback={<DashboardRouteLoading />}><SobreNosPage /></Suspense> },
  ...ROTAS_DE_ASSUNTO.map((path) => ({ path, element: <Suspense fallback={<DashboardRouteLoading />}><AssuntoPage /></Suspense> })),
  { path: '/login', element: <Suspense fallback={<DashboardRouteLoading />}><LoginPage /></Suspense> },
  { path: '/esqueci-senha', element: <Suspense fallback={<DashboardRouteLoading />}><ForgotPasswordPage /></Suspense> },
  { path: '/redefinir-senha', element: <Suspense fallback={<DashboardRouteLoading />}><ResetPasswordPage /></Suspense> },
  { path: '/platform/clients', element: <RequireRole role="super_admin"><Suspense fallback={<RouteContentFallback />}><ClientsPage /></Suspense></RequireRole> },
  { path: '/platform/users', element: <RequireRole role="super_admin"><Suspense fallback={<RouteContentFallback />}><PlatformUsersPage /></Suspense></RequireRole> },
  { path: '/hospitals', element: <RequireRole><Suspense fallback={<RouteContentFallback />}><HospitalsPage /></Suspense></RequireRole> },
  { path: '/hospitals/:id', element: <RequireRole><Suspense fallback={<RouteContentFallback />}><HospitalDetailPage /></Suspense></RequireRole> },
  { path: '/sectors', element: <LegacyRedirect to="/hospitals" /> },
  { path: '/assets', element: <RequireRole><RequireEquipmentRole><Suspense fallback={<RouteContentFallback />}><AssetsPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/assets/new', element: <RequireRole><RequireEquipmentRole editorOnly><Suspense fallback={<RouteContentFallback />}><EquipmentFormPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/assets/:id/edit', element: <RequireRole><RequireEquipmentRole editorOnly><Suspense fallback={<RouteContentFallback />}><EquipmentFormPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/assets/:id', element: <RequireRole><RequireEquipmentRole><Suspense fallback={<RouteContentFallback />}><EquipmentDetailPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/reports', element: <LegacyRedirect to={ABA_PADRAO} /> },
  { path: '/reports/export', element: <LegacyRedirect to={ROTA_RELATORIOS} /> },
  { path: `${ROTA_INDICADORES}/:tema?`, element: <RequireRole role="admin_cliente"><Suspense fallback={<RouteContentFallback />}><ReportsPage /></Suspense></RequireRole> },
  { path: ROTA_RELATORIOS, element: <RequireRole role="admin_cliente"><Suspense fallback={<RouteContentFallback />}><RelatoriosPage /></Suspense></RequireRole> },
  { path: `${ROTA_RELATORIOS}/minhas`, element: <RequireRole role="admin_cliente"><Suspense fallback={<RouteContentFallback />}><MinhasExportacoesPage /></Suspense></RequireRole> },
  { path: `${ROTA_RELATORIOS}/:tipo`, element: <RequireRole role="admin_cliente"><Suspense fallback={<RouteContentFallback />}><RelatorioPage /></Suspense></RequireRole> },
  { path: '/settings', element: <SettingsIndexRedirect /> },
  { path: '/settings/cadastros/fornecedores', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><FornecedoresPage /></Suspense></RequireRole> },
  { path: '/settings/cadastros/fornecedores/:id', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><FornecedorDetailPage /></Suspense></RequireRole> },
  { path: '/settings/cadastros/contratos', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><ContratosPage /></Suspense></RequireRole> },
  { path: '/settings/cadastros/contratos/:id', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><ContratoDetailPage /></Suspense></RequireRole> },
  { path: '/settings/cadastros/categorias', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><CategoriesPage /></Suspense></RequireRole> },
  { path: '/settings/regras/sla', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><SlaPolicyPage /></Suspense></RequireRole> },
  { path: '/settings/regras/qualidade-da-analise', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><QualityWindowPage /></Suspense></RequireRole> },
  { path: '/settings/regras/vida-util', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><VidaUtilPage /></Suspense></RequireRole> },
  { path: '/settings/cadastros/importacoes', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><BatchImportPage /></Suspense></RequireRole> },
  { path: '/settings/empresa/perfil', element: <RequireRole allowPlatformAdmin={false}><Suspense fallback={<RouteContentFallback />}><CompanyProfilePage /></Suspense></RequireRole> },
  { path: '/settings/empresa/usuarios', element: <RequireRole role="admin_cliente"><Suspense fallback={<RouteContentFallback />}><UsersPage /></Suspense></RequireRole> },
  // Rotas antigas: mantidas só como redirecionamento (preservam query string e hash).
  { path: '/settings/categories', element: <LegacyRedirect to="/settings/cadastros/categorias" /> },
  { path: '/settings/sla-policy', element: <LegacyRedirect to="/settings/regras/sla" /> },
  { path: '/settings/quality-analysis', element: <LegacyRedirect to="/settings/regras/qualidade-da-analise" /> },
  { path: '/settings/imports', element: <LegacyRedirect to="/settings/cadastros/importacoes" /> },
  { path: '/settings/company', element: <LegacyRedirect to="/settings/empresa/perfil" /> },
  { path: '/settings/users', element: <LegacyRedirect to="/settings/empresa/usuarios" /> },
  { path: '/categories', element: <LegacyRedirect to="/settings/cadastros/categorias" /> },
  { path: '/settings/sla', element: <LegacyRedirect to="/settings/regras/sla" /> },
  { path: '/sla-policy', element: <LegacyRedirect to="/settings/regras/sla" /> },
  { path: '/imports', element: <LegacyRedirect to="/settings/cadastros/importacoes" /> },
  { path: '/users', element: <LegacyRedirect to="/settings/empresa/usuarios" /> },
  { path: '/platform-users', element: <LegacyRedirect to="/platform/users" /> },
  { path: '/preventive-plans', element: <LegacyRedirect to="/work-orders/rotinas" /> },
  { path: '/preventive-campaigns', element: <LegacyRedirect to="/work-orders/campanhas" /> },
  { path: '/preventive-campaigns/new', element: <LegacyRedirect to="/work-orders/campanhas/new" /> },
  { path: '/preventive-campaigns/:id', element: <LegacyRedirect to="/work-orders/campanhas/:id" /> },
  { path: '/access-denied', element: <AccessDeniedRoute /> },
  { path: '/tickets', element: <RequireTicketListAccess><Suspense fallback={<RouteContentFallback />}><TicketsPage /></Suspense></RequireTicketListAccess> },
  { path: '/tickets/:id', element: <RequireTicketAccess><Suspense fallback={<RouteContentFallback />}><TicketDetailPage /></Suspense></RequireTicketAccess> },
  { path: '/work-orders', element: <RequireRole role="admin_cliente"><Suspense fallback={<RouteContentFallback />}><WorkOrdersPage /></Suspense></RequireRole> },
  { path: '/work-orders/new', element: <RequireRole role="admin_cliente"><Suspense fallback={<RouteContentFallback />}><WorkOrdersPage /></Suspense></RequireRole> },
  { path: '/work-orders/rotinas', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><PreventiveRoutinesPage /></Suspense></RequireRole> },
  { path: '/work-orders/agenda', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><PreventiveAgendaPage /></Suspense></RequireRole> },
  { path: '/work-orders/campanhas', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><PreventiveCampaignsPage /></Suspense></RequireRole> },
  { path: '/work-orders/campanhas/new', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><PreventiveCampaignFormPage /></Suspense></RequireRole> },
  { path: '/work-orders/campanhas/:id', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><PreventiveCampaignDetailPage /></Suspense></RequireRole> },
  { path: '/work-orders/:id', element: <RequireRole role="admin_cliente"><Suspense fallback={<RouteContentFallback />}><WorkOrderDetailPage /></Suspense></RequireRole> },
  // Epic 30: estoque. Admin do Cliente e Técnico (o técnico vê e transfere no seu escopo; cadastro e entrada só o Admin).
  // Epic 36: a primeira aba do Estoque é a visão geral; a lista de itens fica em /estoque/itens.
  { path: '/estoque', element: <RequireRole allowPlatformAdmin={false} deniedTo="/access-denied"><RequireEquipmentRole><Suspense fallback={<RouteContentFallback />}><EstoqueVisaoGeralPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/estoque/itens', element: <RequireRole allowPlatformAdmin={false} deniedTo="/access-denied"><RequireEquipmentRole><Suspense fallback={<RouteContentFallback />}><EstoqueItensPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/estoque/itens/:id', element: <RequireRole allowPlatformAdmin={false} deniedTo="/access-denied"><RequireEquipmentRole><Suspense fallback={<RouteContentFallback />}><EstoqueItemDetailPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/estoque/locais', element: <RequireRole allowPlatformAdmin={false} deniedTo="/access-denied"><RequireEquipmentRole><Suspense fallback={<RouteContentFallback />}><EstoqueLocaisPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/estoque/movimentacoes', element: <RequireRole allowPlatformAdmin={false} deniedTo="/access-denied"><RequireEquipmentRole><Suspense fallback={<RouteContentFallback />}><EstoqueMovimentacoesPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/estoque/retiradas', element: <RequireRole allowPlatformAdmin={false} deniedTo="/access-denied"><RequireEquipmentRole><Suspense fallback={<RouteContentFallback />}><EstoqueRetiradasPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/estoque/contagens', element: <RequireRole allowPlatformAdmin={false} deniedTo="/access-denied"><RequireEquipmentRole><Suspense fallback={<RouteContentFallback />}><EstoqueContagensPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/estoque/contagens/:id', element: <RequireRole allowPlatformAdmin={false} deniedTo="/access-denied"><RequireEquipmentRole><Suspense fallback={<RouteContentFallback />}><EstoqueContagemDetailPage /></Suspense></RequireEquipmentRole></RequireRole> },
  // Story 37.2: requisições de compra (admin e técnico; o interno não acessa).
  { path: '/estoque/requisicoes', element: <RequireRole allowPlatformAdmin={false} deniedTo="/access-denied"><RequireEquipmentRole><Suspense fallback={<RouteContentFallback />}><RequisicoesPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/estoque/requisicoes/:id', element: <RequireRole allowPlatformAdmin={false} deniedTo="/access-denied"><RequireEquipmentRole><Suspense fallback={<RouteContentFallback />}><RequisicaoDetailPage /></Suspense></RequireEquipmentRole></RequireRole> },
  { path: '/estoque/alertas', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><EstoqueAlertasPage /></Suspense></RequireRole> },
  // Epic 32: custos, notas fiscais e indicadores. Só o Admin do Cliente.
  { path: '/custos', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><CustosPage /></Suspense></RequireRole> },
  { path: '/custos/notas', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><NotasFiscaisPage /></Suspense></RequireRole> },
  { path: '/custos/notas/:id', element: <RequireRole role="admin_cliente" allowPlatformAdmin={false} deniedTo="/access-denied"><Suspense fallback={<RouteContentFallback />}><NotaFiscalDetailPage /></Suspense></RequireRole> },
  { path: '/checklists', element: <RequireRole role="admin_cliente"><Suspense fallback={<RouteContentFallback />}><ChecklistsPage /></Suspense></RequireRole> },
  {
    path: '/dashboard',
    element: (
      <RequireRole>
        <Suspense fallback={<RouteContentFallback />}>
          <DashboardPage />
        </Suspense>
      </RequireRole>
    ),
  },
  { path: '/notifications', element: <RequireRole><Suspense fallback={<RouteContentFallback />}><NotificationsPage /></Suspense></RequireRole> },
  { path: '/field', element: <PendingDashboard audience="equipe técnica" /> },
  { path: '/hospital/requests', element: <PendingDashboard audience="solicitações hospitalares" /> },
  { path: '*', element: <UnimplementedRoute /> },
]

const router = createBrowserRouter(routes)

function LegacyRedirect({ to }: { to: string }) {
  const { search, hash } = useLocation()
  const params = useParams()
  return <Navigate to={{ pathname: generatePath(to, params), search, hash }} replace />
}

function PendingDashboard({ audience }: { audience: string }) {
  return (
    <main className="grid min-h-screen place-items-center bg-bg p-6 text-center text-text-primary">
      <div className="max-w-md rounded-2xl border border-border bg-surface p-8">
        <h1 className="text-xl font-semibold">Acesso confirmado</h1>
        <p className="mt-2 text-sm text-text-secondary">A área de {audience} será disponibilizada nas próximas etapas do Veron.</p>
        <a href="/login" className="mt-5 inline-block text-sm text-primary underline">Voltar ao login</a>
      </div>
    </main>
  )
}

function UnimplementedRoute() {
  const location = useLocation()
  return (
    <main className="grid min-h-screen place-items-center bg-bg p-6 text-center text-text-primary">
      <div className="max-w-md rounded-2xl border border-border bg-surface p-8">
        <h1 className="text-xl font-semibold">Esta área ainda está em desenvolvimento</h1>
        <p className="mt-2 text-sm text-text-secondary">O destino <code className="text-text-primary">{location.pathname}</code> será disponibilizado em uma próxima etapa.</p>
        <Link to="/dashboard" className="mt-5 inline-block text-sm text-primary underline">Voltar ao Dashboard</Link>
      </div>
    </main>
  )
}

function AccessDeniedRoute() {
  return (
    <main className="grid min-h-screen place-items-center bg-bg p-6 text-center text-text-primary">
      <div className="max-w-md rounded-lg border border-border bg-surface p-8">
        <h1 className="text-xl font-semibold">Acesso não permitido</h1>
        <p className="mt-2 text-sm text-text-secondary">Seu perfil não tem permissão para acessar esta área.</p>
        <Link to="/dashboard" className="mt-5 inline-block text-sm text-primary underline">Voltar ao Dashboard</Link>
      </div>
    </main>
  )
}

function DashboardRouteLoading() {
  return (
    <main aria-busy="true" className="grid min-h-screen place-items-center bg-bg text-text-secondary">
      <span className="text-sm">Abrindo dashboard…</span>
    </main>
  )
}

function RequireEquipmentRole({ children, editorOnly = false }: PropsWithChildren<{ editorOnly?: boolean }>) {
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  const roles = auth.user?.roles ?? []
  const allowed = editorOnly
    ? roles.includes('admin_cliente')
    : roles.includes('admin_cliente') || roles.includes('tecnico')
  return allowed ? children : <Navigate to="/access-denied" replace />
}

function RequireTicketListAccess({ children }: PropsWithChildren) {
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  if (useAuthRestoring()) return <SessionRestoring />
  if (!auth.isAuthenticated || !auth.user) return <RedirectToLogin />
  return auth.user.roles.includes('admin_cliente') ? children : <Navigate to="/access-denied" replace />
}

function RequireTicketAccess({ children }: PropsWithChildren) {
  const auth = useSyncExternalStore(subscribeAuthState, getAuthState, getAuthState)
  if (useAuthRestoring()) return <SessionRestoring />
  if (!auth.isAuthenticated || !auth.user) return <RedirectToLogin />
  const canReadTicket = auth.user.roles.some((role) => ['admin_cliente', 'tecnico', 'interno_hospital'].includes(role))
  return canReadTicket ? children : <Navigate to="/access-denied" replace />
}

export function AppRouter() {
  return <RouterProvider router={router} />
}
