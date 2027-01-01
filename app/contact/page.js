export const metadata = {
  title: 'Contact — Arun Thapa',
};

const PORTRAIT_URL =
  'https://res.cloudinary.com/ycfozzue/image/upload/f_auto,q_auto,w_1200,c_limit/v1798818537/arun-site/contact/arun-portrait.jpg';

export default function ContactPage() {
  return (
    <section className="view" id="v-contact" aria-label="Contact">
      <h1 className="kicker">Contact</h1>
      <div className="contact-split">
        <figure className="contact-photo">
          <img src={PORTRAIT_URL} alt="Arun Thapa" />
        </figure>
        <div className="about">
          <div>
            <h2>about me</h2>
            <p>
              I’m Arun, a filmmaker and photographer based in Delhi. I document
              places and the ways people connect with them, bringing my own sense
              of nostalgia to the stories I tell. I’m drawn to the warmth and
              texture of analogue film, and that sensibility finds its way into
              my work. I take each project from direction through to the final
              deliverables myself.
            </p>
          </div>
          <div>
            <p>
              work with me :{' '}
              <a href="mailto:hello.arunthapa@gmail.com">
                hello.arunthapa@gmail.com
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
