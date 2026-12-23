export const metadata = {
  title: 'Contact — Arun Thapa',
};

export default function ContactPage() {
  return (
    <section className="view" id="v-contact" aria-label="Contact">
      <h1 className="kicker">Contact</h1>
      <div className="about">
        <div>
          <h2>About</h2>
          <p>
            I’m a filmmaker and photographer based out of Delhi. I moodboard and
            plan my shoots, but I capture them as I experience them. My first
            experience of a place decides the visual language, and I finish in
            post with a nostalgic, filmic look.
          </p>
        </div>
        <div>
          <h2>Contact</h2>
          <ul>
            <li>
              <a href="mailto:hello.arunthapa@gmail.com">
                <span>hello.arunthapa@gmail.com</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
