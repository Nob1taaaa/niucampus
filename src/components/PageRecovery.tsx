import { Component, type ReactNode } from "react";
import { useLocation } from "react-router-dom";

class PageBoundary extends Component<{children:ReactNode}> {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }

  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl" role="alert">This page couldn’t load</h1>
      <p>Check your connection and try again. Reloading clears unsent drafts.</p>
      <button onClick={()=>window.location.reload()} className="rounded-xl bg-primary py-3 font-bold text-white">Reload page</button>
      <a href="/" className="py-2 text-center font-bold text-primary">Return home</a>
    </main>;
  }
}

export default function PageRecovery({children}:{children:ReactNode}) {
  const {pathname}=useLocation();
  return <PageBoundary key={pathname}>{children}</PageBoundary>;
}
