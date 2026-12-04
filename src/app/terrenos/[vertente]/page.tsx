import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { VERTICALS, verticalBySlug } from '@/domain/verticals';
import { Experience } from '@/components/experience/Experience';

// Jornada guiada de cada vertente. O condomínio abre na página inicial (mesma experiência).
export const dynamicParams = false;
export function generateStaticParams() {
  return VERTICALS.map((v) => ({ vertente: v.slug }));
}

type Props = { params: Promise<{ vertente: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = verticalBySlug((await params).vertente);
  if (!v) return { title: 'Vertente' };
  return { title: `${v.title} — jornada`, description: `${v.promise} ${v.door} Estudo conceitual com dados fictícios.`, alternates: v.id === 'condominium' ? { canonical: '/' } : undefined };
}

export default async function VerticalPage({ params }: Props) {
  const v = verticalBySlug((await params).vertente);
  if (!v) notFound();
  if (v.id === 'condominium') redirect('/');
  return <Experience slug={v.studySlug} />;
}
