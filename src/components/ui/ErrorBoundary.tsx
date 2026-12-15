import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
  };

  static getDerivedStateFromError(): State {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught error:', {
        name: error.name,
        componentStack: info.componentStack,
      });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#202124] text-[#F5F5F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#FF4D4D]/60 bg-[#26272B] rounded-[2px] p-6 space-y-4">
            <h1 className="text-xl font-bold text-[#F5F5F5]">
              เกิดข้อผิดพลาด / Unexpected Error
            </h1>
            <p className="text-sm text-[#A0A0A5] leading-relaxed">
              ระบบพบข้อผิดพลาดที่ไม่คาดคิด กรุณารีโหลดหน้าเว็บใหม่อีกครั้ง
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 py-2.5 bg-[#C6FF00] text-[#202124] font-semibold text-sm rounded-[2px] cursor-pointer hover:bg-[#D4FF33] transition-colors"
            >
              รีโหลดหน้า / Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
