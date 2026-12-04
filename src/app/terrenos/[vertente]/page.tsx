import { notFound, redirect } from 'next/navigation';
import { VERTICALS, verticalBySlug } from '@/domain/verticals';
import { experiencePath } from '@/domain/study';

// As vertentes não têm mais página própria: estão todas na landing, em sequência.
// Os endereços antigos levam à altura da vertente na página inicial.
export const dynamicParams = false;
export function generateStaticParams() {
  return VERTICALS.map((v) => ({ vertente: v.slug }));
}

type Props = { params: Promise<{ vertente: string }> };

export default async function VerticalPage({ params }: Props) {
  const v = verticalBySlug((await params).vertente);
  if (!v) notFound();
  redirect(experiencePath(v.id));
}
