import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './ui';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-canvas">
          <div className="max-w-md w-full bg-surface border border-border rounded-2xl p-8 text-center shadow-soft">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-danger flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-semibold text-ink">Something went wrong</h1>
            <p className="text-sm text-muted mt-2">{this.state.message || 'An unexpected UI error occurred.'}</p>
            <Button className="mt-6" onClick={() => window.location.reload()}>
              <RefreshCw className="w-4 h-4" /> Reload application
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
