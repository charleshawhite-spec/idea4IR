import { Logo } from "./Header";

export function Footer() {
  return (
    <footer className="footer">
      <div className="inner">
        <div>
          <a href="#home" className="brand"><Logo />Early Warning Brief</a>
          <p>Political early warning for governments, NGOs, international organisations and companies.</p>
        </div>
        <div>
          <h4>Product</h4>
          <a href="#alerts">Alerts</a>
          <a href="#focus">Focus areas</a>
          <a href="#sources">Sources</a>
          <a href="#note">Daily note</a>
        </div>
        <div>
          <h4>About</h4>
          <a href="#about">How it works</a>
          <a href="#setup">Change your profile</a>
        </div>
        <p className="fine">Prototype, {new Date().getFullYear()}. Alerts shown are sample scenarios and do not describe real events.</p>
      </div>
    </footer>
  );
}
