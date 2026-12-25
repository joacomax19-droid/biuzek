import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Ocurrió un error inesperado.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('BIUZEK ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#0f0f0f] p-6 text-center text-white">
          <div className="max-w-md rounded-2xl border border-[#2a2a2a] bg-[#181818] p-8">
            <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-400" />
            <h1 className="text-lg font-bold">Algo salió mal</h1>
            <p className="mt-2 text-sm text-[#a3a3a3]">
              No pudimos cargar esta sección correctamente. Intenta recargar la página.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#2f95f6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2382dd]"
            >
              <RotateCcw className="h-4 w-4" />
              Recargar
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
