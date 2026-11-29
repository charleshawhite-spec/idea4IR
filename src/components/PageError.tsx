import { Component, type ReactNode } from "react";

/** Shows what went wrong on one page instead of a blank site; the header, footer and other pages keep working. */
export class PageError extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="stack">
        <h1>This page could not be shown</h1>
        <p className="error">{this.state.error.message}</p>
        <p className="hint">The rest of the site still works. Reloading usually helps after an update; if it keeps happening, please tell us what you clicked.</p>
        <div className="row"><button className="btn" onClick={() => location.reload()}>Reload</button></div>
      </div>
    );
  }
}
