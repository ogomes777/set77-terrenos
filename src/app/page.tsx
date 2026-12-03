import { Experience } from '@/components/experience/Experience';
import { DEMO_MASTERPLAN } from '@/adapters/demo/repository';

export default function Home() {
  return <Experience slug={DEMO_MASTERPLAN.development.slug} />;
}
