import { Component, type ReactNode } from 'react';

import { logError } from '../../data/log.ts';

const HOME_URL = import.meta.env.BASE_URL;

interface State {
  readonly failed: boolean;
}

/** Last-resort error page: a render failure never leaves a blank screen or shows internals. */
export class ErrorBoundary extends Component<{ readonly children: ReactNode }, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(): void {
    // Only an event name is logged: stack traces and component data stay out of the console.
    logError('render_failed');
  }

  override render(): ReactNode {
    if (!this.state.failed) {
      return this.props.children;
    }
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-[16px] px-[32px] text-center">
        <h1 className="m-0 font-display text-[40px] font-normal leading-none">Something went wrong</h1>
        <p className="m-0 text-[16px] leading-[1.7]">Please reload the page. If it keeps happening, message us on Instagram.</p>
        <a href={HOME_URL} className="inline-flex min-h-[52px] items-center rounded-full bg-wine px-[34px] text-[13px] font-bold tracking-[2px] text-cream no-underline">
          BACK TO HOME
        </a>
      </main>
    );
  }
}
