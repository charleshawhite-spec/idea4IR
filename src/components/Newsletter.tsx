// Buttondown holds the subscriber list; the form posts straight to it, so this site never stores an address.
const SUBSCRIBE = "https://buttondown.com/api/emails/embed-subscribe/charleshawhite";

export function Newsletter() {
  return (
    <form className="newsletter" action={SUBSCRIBE} method="post" target="_blank">
      <label htmlFor="nl-email"><b>Get the brief by email</b><span className="hint">The 10 most-reported stories, every morning at 06:30 UTC. Free, unsubscribe any time.</span></label>
      <div className="row">
        <input id="nl-email" type="email" name="email" required placeholder="you@example.org" autoComplete="email" />
        <button className="btn" type="submit">Subscribe</button>
      </div>
    </form>
  );
}
