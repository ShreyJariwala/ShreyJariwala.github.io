import { ArrowUpRight, Calendar, ContactRound } from "lucide-react";
import { LINKEDIN_URL, GITHUB_URL, UPWORK_URL } from "../lib/links";
import { bookingURL, formID } from "../data/contact";
import { Mark } from "./Mark";

export default function Contact() {
  return (
    <section id="contact" className="page-width page-section">
      <h2>Get in touch</h2>
      <div className="contact-routes">
        {bookingURL && (
          <a className="button primary" href={bookingURL}>
            <Calendar />
            Book a call
          </a>
        )}
        {formID && (
          <form
            id="message-form"
            method="post"
            action={`https://formspree.io/f/${formID}`}
          >
            <input
              type="text"
              name="_gotcha"
              hidden
              tabIndex="-1"
              autoComplete="off"
            />
            <label>
              Name
              <input name="name" autoComplete="name" required />
            </label>
            <label>
              Email or phone
              <input name="contact" required aria-describedby="contact-error" />
            </label>
            <p id="contact-error" role="alert"></p>
            <label>
              What would you like to talk about?
              <span>
                A system you need, a process to improve, a role, or a tool on
                this site.
              </span>
              <textarea rows="4" name="message" required />
            </label>
            <button className="button primary">Send message</button>
            <p>Formspree delivers your message.</p>
            <p role="status"></p>
          </form>
        )}
      </div>
      <div className="contact-links">
        {Object.entries({
          LinkedIn: LINKEDIN_URL,
          GitHub: GITHUB_URL,
          Upwork: UPWORK_URL,
        }).map(([name, href]) => (
          <a
            key={name}
            className={
              name === "LinkedIn" && !bookingURL && !formID
                ? "button primary"
                : "button"
            }
            href={href}
          >
            <Mark name={name} />
            {name}
            <ArrowUpRight />
          </a>
        ))}
        <a className="button" href="/shrey.vcf" download>
          <ContactRound />
          Save contact
        </a>
        <details>
          <summary>Show QR code</summary>
          <img
            width="160"
            height="160"
            src="/contact.svg"
            alt="Scan to save my contact card"
          />
        </details>
      </div>
    </section>
  );
}
