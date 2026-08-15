import { Component, type ReactNode } from "react";

interface Props { children: ReactNode; }
interface State { error: Error | null; }

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex items-center justify-center p-8">
          <div className="bg-surface-800 border border-coral-400/30 rounded-xl p-6 max-w-md w-full text-center space-y-4">
            <span className="text-4xl">💥</span>
            <h2 className="text-lg font-display font-semibold text-white">Something went wrong</h2>
            <pre className="text-xs text-coral-400 bg-surface-900 rounded-lg p-3 overflow-auto max-h-32 text-left font-mono">
              {this.state.error.message}
            </pre>
            <button
              onClick={() => this.setState({ error: null })}
              className="px-4 py-2 bg-gold-500/15 text-gold-400 border border-gold-500/30 rounded-lg hover:bg-gold-500/25 transition-colors text-sm font-medium"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
