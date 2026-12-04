'use client';
// Landing contínua: as quatro vertentes na mesma página, uma depois da outra, na ordem
// condomínio → natureza e serras → áreas industriais → grandes áreas. Não há capítulo para
// escolher: rolando, a câmera sobe no fim de cada vertente e a paisagem seguinte entra por cima,
// sobre o mesmo fundo, sem borda nem faixa entre elas.
import { useEffect, useState } from 'react';
import { VERTICALS } from '@/domain/verticals';
import { getRepository } from '@/adapters/repository';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { Experience } from './Experience';
import { Notice } from './Overlays';

export function Landing() {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // deep link para um ID que nenhuma vertente tem (cada vertente cuida dos seus)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const deep = params.get('lote') ?? params.get('terreno');
    if (!deep) return;
    const known = getRepository()
      .allStudies()
      .some((st) => st.lots.some((l) => l.id === deep));
    if (!known) setNotice(`“${deep.slice(0, 40)}” não encontrado em nenhum estudo desta página. Escolha no mapa ou na lista de cada vertente.`);
  }, []);

  return (
    <>
      <SiteHeader
        actions={
          <div className="header-slot" ref={setSlot}>
            {!slot && (
              <nav className="header-actions" aria-label="Principal">
                <a className="btn btn-primary" href="#conversar">
                  Conversar
                </a>
              </nav>
            )}
          </div>
        }
      />
      <main id="conteudo" className="landing" tabIndex={-1}>
        {VERTICALS.map((v, i) => (
          <Experience
            key={v.id}
            slug={v.studySlug}
            segment={{ index: i, count: VERTICALS.length, next: VERTICALS[i + 1] ?? null, headerSlot: slot }}
          />
        ))}
      </main>
      <SiteFooter />
      {notice && <Notice text={notice} onClose={() => setNotice(null)} />}
      <p className="concept-flag" aria-hidden="true">
        Estudo conceitual · geometria e dados fictícios
      </p>
    </>
  );
}
