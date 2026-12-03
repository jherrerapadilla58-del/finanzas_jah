import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let readable =
      'Ocurrió un error inesperado al cargar o guardar tu información financiera.';
    if (error.message.includes('Quota exceeded')) {
      readable =
        'Se alcanzó el límite diario gratuito de consultas de la base de datos. Intenta nuevamente mañana.';
    } else if (error.message.includes('Missing or insufficient permissions')) {
      readable =
        'No tienes permisos para realizar esta acción en la base de datos. Verifica tu sesión.';
    }
    return {
      hasError: true,
      errorMessage: readable,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary capturó un error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleSignOutAndReset = async () => {
    try {
      await signOut(auth);
    } finally {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f6f4ec] text-[#141917] flex items-center justify-center p-6">
          <div className="mockup-card rounded-[24px] max-w-md w-full p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl font-semibold text-[#141917]">
              Algo salió mal
            </h1>
            <p className="mt-2 text-sm text-[#5B6560] leading-relaxed">
              {this.state.errorMessage}
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#085E43] hover:bg-[#064A35] text-white text-sm font-semibold cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Reintentar</span>
              </button>
              <button
                type="button"
                onClick={() => void this.handleSignOutAndReset()}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#F3F2ED] hover:bg-[#E7E5DC] text-[#3F4844] text-sm font-medium cursor-pointer"
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
