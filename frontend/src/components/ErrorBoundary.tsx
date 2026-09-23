import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: React.ReactNode;
}

interface State {
  error: Error | null;
}

export class ClientErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('[App crash]', error);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-surface flex items-center justify-center p-6">
          <div className="bg-surface-container-lowest max-w-md w-full p-8 rounded-2xl border border-error/30 shadow-2xl text-center">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-error/10 text-error flex items-center justify-center mb-5">
              <AlertTriangle size={32} />
            </div>
            <h1 className="text-xl font-bold text-on-surface mb-2">Something went wrong</h1>
            <p className="text-sm text-on-surface-variant mb-2">
              The app hit an unexpected error while rendering this screen.
            </p>
            <p className="text-xs text-error bg-error/5 border border-error/20 rounded-lg px-3 py-2 mb-6 font-mono break-words">
              {String(this.state.error?.message || this.state.error)}
            </p>
            <button
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary rounded-xl font-bold text-sm shadow-md hover:opacity-90 transition active:scale-95"
            >
              <RefreshCw size={16} /> Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
