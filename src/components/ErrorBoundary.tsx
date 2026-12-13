import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = 'An unexpected error occurred while loading the marketplace.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed.error) {
        if (parsed.error.includes('Quota exceeded')) {
          readable =
            'Daily database quota reached. Quotas reset at midnight Pacific time.';
        } else if (parsed.error.includes('Missing or insufficient permissions')) {
          readable =
            'Access restricted. Make sure you are signed in with a verified @vitapstudent.ac.in account.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F9F8F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E6E4DF] rounded-xl p-8 space-y-5">
            <div className="w-11 h-11 rounded-lg bg-[#B42318]/10 text-[#B42318] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-semibold text-[#141923]">
                Something went wrong
              </h1>
              <p className="text-sm text-[#5A6270] leading-relaxed">{this.state.message}</p>
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg bg-[#1B365D] text-white text-sm font-medium hover:bg-[#132846] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Marketplace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
