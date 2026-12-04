'use client';
// Moldura de cena (altura pela faixa da jornada, revelação ao entrar) e a passagem
// entre vertentes da landing contínua.
import { useEffect, useRef } from 'react';
import { VERTICALS } from '@/domain/verticals';
import { sceneById, sceneHeightVh, type SceneId } from '@/features/journey/shots';
import { useExperience } from './context';

function useVisible<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) el.classList.add('is-visible');
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

export function Scene({ id, children, className }: { id: SceneId; children: React.ReactNode; className?: string }) {
  const { journey, aid, segment } = useExperience();
  const s = sceneById(journey, id)!;
  const ref = useVisible<HTMLElement>();
  // Na landing, a conversa fica só no fim da página: nas outras vertentes a faixa dela vira a
  // passagem para a próxima (a câmera sobe e a paisagem seguinte entra por cima).
  if (id === 'conversation' && segment?.next) return <Bridge />;
  return (
    <section
      ref={ref}
      id={aid(s.anchor)}
      className={`scene${className ? ` ${className}` : ''}`}
      data-scene={id}
      style={id === 'conversation' ? { minHeight: `${sceneHeightVh(journey, s)}vh` } : { height: `${sceneHeightVh(journey, s)}vh` }}
      aria-labelledby={aid(`${s.anchor}-t`)}
    >
      <div className="scene-inner">{children}</div>
    </section>
  );
}

/** Passagem entre uma vertente e a seguinte, na mesma página. Sem borda nem faixa: só texto sobre a cena. */
function Bridge() {
  const { journey, aid, segment } = useExperience();
  const s = sceneById(journey, 'conversation')!;
  const ref = useVisible<HTMLElement>();
  const next = segment!.next!;
  return (
    <section ref={ref} id={aid('a-seguir')} className="scene scene-bridge" data-scene="conversation" style={{ height: `${sceneHeightVh(journey, s)}vh` }} aria-labelledby={aid('a-seguir-t')}>
      <div className="scene-inner">
        <div className="copy">
          <p className="eyebrow reveal">Na sequência</p>
          <h2 id={aid('a-seguir-t')} className="display reveal">
            {next.title}
          </h2>
          <p className="lede reveal">{next.door}</p>
        </div>
      </div>
    </section>
  );
}

/** As quatro vertentes da página, na ordem em que aparecem ao rolar (sem clique, sem trocar de página). */
export function Sequence() {
  return (
    <p className="sequence reveal">
      {VERTICALS.map((v, i) => (
        <span key={v.id}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          {v.title}
        </span>
      ))}
      <span className="sequence-hint">Role para descer por todas.</span>
    </p>
  );
}
