import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { PropsWithChildren } from "react";
import { Link } from "react-router-dom";
import { ThemeSwitcher } from "@/app/ThemeSwitcher";
import { getRoleLandingPath } from "@/features/auth/hooks/useLogin";
import { getAuthState, subscribeAuthState } from "@/features/auth/session";
import { ScrollProgress } from "./ScrollProgress";
import { NOME_PRODUTO, TAGLINE } from "../brand";
import type { Agendar } from "../content/origem";
import { Marca } from "./Marca";
import { BotaoMenu, FolhaDoMenu } from "./MenuMovel";
import { NavegacaoLP } from "./NavegacaoLP";
import { focusRing, landingButtonClasses } from "./button-classes";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "../landing.css";
import { BrandMark } from "@/components/brand/BrandMark";
import { Instagram, Linkedin } from "lucide-react";

/** Destino do botão "Entrar": painel do papel quando há sessão; senão (ou papel desconhecido) /login. */
function useEnterTarget() {
  const auth = useSyncExternalStore(
    subscribeAuthState,
    getAuthState,
    getAuthState,
  );
  const panel =
    auth.isAuthenticated && auth.user
      ? getRoleLandingPath(auth.user.roles)
      : null;
  return panel
    ? { to: panel, label: "Ir para o painel" }
    : { to: "/login", label: "Entrar" };
}

function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return scrolled;
}

/** Verdadeiro enquanto o hero ainda aparece abaixo do cabeçalho; sem hero na página (páginas legais) é falso. */
function useHeroVisivel() {
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    const atualizar = () => {
      const hero = document.getElementById("hero");
      setVisivel(Boolean(hero) && hero!.getBoundingClientRect().bottom > 72);
    };
    atualizar();
    window.addEventListener("scroll", atualizar, { passive: true });
    window.addEventListener("resize", atualizar);
    return () => {
      window.removeEventListener("scroll", atualizar);
      window.removeEventListener("resize", atualizar);
    };
  }, []);
  return visivel;
}

interface LandingLayoutProps {
  /**
   * Abre o formulário "Agendar demonstração". Sem ele (páginas legais, fora da landing) o botão vira um link para
   * /#contato e as âncoras de seção passam a apontar para a landing (/#recursos etc.).
   */
  onAgendar?: Agendar;
}

export function LandingLayout({
  children,
  onAgendar,
}: PropsWithChildren<LandingLayoutProps>) {
  const enter = useEnterTarget();
  const scrolled = useScrolled();
  const heroVisivel = useHeroVisivel();
  const [menuAberto, setMenuAberto] = useState(false);
  const fecharMenu = useCallback(() => setMenuAberto(false), []);
  const base = onAgendar ? "" : "/";

  return (
    <div className="landing min-h-screen font-sans text-base leading-relaxed">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:font-semibold focus:text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-text-primary"
      >
        Ir para o conteúdo
      </a>
      <ScrollProgress />

      <header
        className="landing-nav sticky top-0 z-20"
        data-scrolled={scrolled}
      >
        <div className="mx-auto flex h-[72px] w-[min(1120px,100%-32px)] items-center gap-4 lg:gap-6">
          <a
            href={onAgendar ? "#topo" : "/"}
            aria-label={`${NOME_PRODUTO}, início da página`}
            className={`rounded-md ${focusRing}`}
          >
            <Marca />
          </a>
          <NavegacaoLP base={base} />
          <div className="ml-auto flex items-center gap-2">
            <ThemeSwitcher variant="landing" />
            <Link
              to={enter.to}
              className={`${landingButtonClasses.ghost} px-4`}
            >
              {enter.label}
            </Link>
            {onAgendar ? (
              <button
                type="button"
                onClick={() => onAgendar(undefined, 'menu')}
                className={`${landingButtonClasses.primary} ${heroVisivel ? "!bg-[var(--primary-soft)] !text-[var(--primary-text)] hover:!bg-[var(--primary-soft)]" : ""} hidden px-4 sm:inline-flex`}
              >
                Agendar demonstração
              </button>
            ) : (
              <a
                href="/#contato"
                className={`${landingButtonClasses.primary} ${heroVisivel ? "!bg-[var(--primary-soft)] !text-[var(--primary-text)] hover:!bg-[var(--primary-soft)]" : ""} hidden px-4 sm:inline-flex`}
              >
                Agendar demonstração
              </a>
            )}
            <BotaoMenu aberto={menuAberto} onAlternar={() => setMenuAberto((v) => !v)} controla="menu-movel" />
          </div>
        </div>
      </header>
      <FolhaDoMenu id="menu-movel" aberta={menuAberto} base={base} onFechar={fecharMenu} onAgendar={onAgendar} />

      <main id="conteudo" tabIndex={-1} className="outline-none">
        {children}
      </main>

      <footer className="border-t border-border bg-surface/40 text-sm text-text-muted">
        <div className="mx-auto w-[min(1120px,100%-32px)]">
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 border-b border-border py-8 sm:gap-x-8 sm:gap-y-10 sm:py-12 lg:grid-cols-[1.35fr_1fr_1fr_1fr] lg:gap-8">
            <div className="col-span-2 max-w-xs lg:col-span-1">
              <BrandMark height={56} alt="" />
              <p className="mt-4 text-sm leading-6 text-text-secondary">
                {TAGLINE}
              </p>
              <div className="mt-3 flex items-center gap-1">
              <a
                href="https://www.instagram.com/veron.system/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram da Veron, @veron.system (abre em nova aba)"
                className={`inline-flex size-9 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface-hi hover:text-text-primary ${focusRing}`}
              >
                <Instagram aria-hidden="true" size={18} />
              </a>
              <a
                href="https://br.linkedin.com/company/veron-system"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn da Veron (abre em nova aba)"
                className={`inline-flex size-9 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface-hi hover:text-text-primary ${focusRing}`}
              >
                <Linkedin aria-hidden="true" size={18} />
              </a>
              </div>
            </div>

            <nav aria-label="Navegação do produto">
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-text-primary">
                Explorar
              </h2>
              <ul className="space-y-2 text-sm text-text-secondary">
                <li><a href={`${base}#recursos`} className={`rounded-md hover:text-text-primary ${focusRing}`}>Recursos</a></li>
                <li><a href={`${base}#conformidade`} className={`rounded-md hover:text-text-primary ${focusRing}`}>Conformidade</a></li>
                <li><a href={`${base}#para-quem`} className={`rounded-md hover:text-text-primary ${focusRing}`}>Para quem</a></li>
                <li><a href={`${base}#contato`} className={`rounded-md hover:text-text-primary ${focusRing}`}>Contato</a></li>
              </ul>
            </nav>

            <nav aria-label="Informações institucionais">
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-text-primary">
                Institucional
              </h2>
              <ul className="space-y-2 text-sm text-text-secondary">
                <li><Link to="/sobre" className={`rounded-md hover:text-text-primary ${focusRing}`}>Sobre nós</Link></li>
                <li><Link to="/privacidade" className={`rounded-md hover:text-text-primary ${focusRing}`}>Privacidade</Link></li>
                <li><Link to="/termos" className={`rounded-md hover:text-text-primary ${focusRing}`}>Termos de uso</Link></li>
              </ul>
            </nav>

            <div className="col-span-2 lg:col-span-1">
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-text-primary">
                Acesso
              </h2>
              <div className="flex flex-col gap-3">
                <Link
                  to={enter.to}
                  className={`${landingButtonClasses.ghost} px-4`}
                >
                  {enter.label}
                </Link>
                {onAgendar ? (
                  <button
                    type="button"
                    onClick={() => onAgendar(undefined, 'rodape')}
                    className={`${landingButtonClasses.primary} px-4`}
                  >
                    Agendar demonstração
                  </button>
                ) : (
                  <a href="/#contato" className={`${landingButtonClasses.primary} px-4`}>
                    Agendar demonstração
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 py-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <p>
              © {new Date().getFullYear()} {NOME_PRODUTO}. Todos os direitos reservados.
            </p>
            <p>Telas e números são exemplos ilustrativos.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
