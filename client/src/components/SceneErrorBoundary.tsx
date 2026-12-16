import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  error: Error | null
}

export class SceneErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('EUROVERSE scene error', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <div className="flex h-full w-full items-center justify-center bg-[#f4efe6] px-6 text-center">
            <div className="max-w-md rounded-2xl border border-white/50 bg-white/70 px-5 py-4 shadow-lg backdrop-blur-md">
              <p className="font-serif text-lg text-[#2c2418]">월드를 그리지 못했습니다</p>
              <p className="mt-2 font-serif text-sm text-[#6b5a3e]">
                브라우저를 새로고침하거나 WebGL이 켜져 있는지 확인해 주세요.
              </p>
            </div>
          </div>
        )
      )
    }
    return this.props.children
  }
}
