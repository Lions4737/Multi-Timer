import { TimersProvider } from '@/state/TimersContext';
import { Header } from '@/components/Header';
import { TimerGrid } from '@/components/TimerGrid';

export default function HomePage() {
  return (
    <TimersProvider>
      <Header />
      <main>
        <TimerGrid />
      </main>
    </TimersProvider>
  );
}
