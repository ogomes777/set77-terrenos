'use client';
// Moldura de cena (altura pela faixa da jornada, revelação ao entrar) e portas das vertentes.
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { VERTICALS } from '@/domain/verticals';
import { experiencePath } from '@/domain/study';
import { sceneById, sceneHeightVh, type SceneId } from '@/features/journey/shots';
import { useExperience } from './context';

export function Scene({ id, children, className }: { id: SceneId; children: React.ReactNode; className?: string }) {
  const { journey } = useExperience();
  const s = sceneById(journey, id)!;
  const ref = useRef<HTMLElement>(null);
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
  return (
    <section
      ref={ref}
      id={s.anchor}
      className={`scene${className ? ` ${className}` : ''}`}
      data-scene={id}
      style={id === 'conversation' ? { minHeight: `${sceneHeightVh(journey, s)}vh` } : { height: `${sceneHeightVh(journey, s)}vh` }}
      aria-labelledby={`${s.anchor}-t`}
    >
      <div className="scene-inner">{children}</div>
    </section>
  );
}

/** Portas para as quatro jornadas (cada vertente tem a sua). */
export function Doors({ current }: { current: string }) {
  return (
    <nav className="doors reveal" aria-label="Vertentes">
      {VERTICALS.map((v) =>
        v.id === current ? (
          <a key={v.id} href={`#${current === 'condominium' ? 'chegada' : 'conteudo'}`} className="door is-primary" aria-current="page">
            <strong>{v.title}</strong>
            <span>{v.door}</span>
            <small>Você está aqui · role para entrar</small>
          </a>
        ) : (
          <Link key={v.id} href={experiencePath(v.id)} className="door">
            <strong>{v.title}</strong>
            <span>{v.door}</span>
            <small>Abrir a jornada</small>
          </Link>
        ),
      )}
    </nav>
  );
}

