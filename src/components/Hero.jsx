import { ArrowDown, ArrowUpRight, MapPin } from "lucide-react";
import { bookingURL } from "../data/contact";
import { Mark } from "./Mark";

export default function Hero() {
  return (
    <section className="intro page-width">
      <div>
        <p className="location">
          <MapPin size={16} /> Toronto, Canada
        </p>
        <h1>Shrey Jariwala</h1>
        <p>
          I set up and connect business systems, from ERP and{" "}
          <strong>
            <Mark name="Power BI" /> Power BI
          </strong>{" "}
          reports to everyday automation.
        </p>
        <div className="actions">
          <a className="button primary" href={bookingURL || "#contact"}>
            {bookingURL ? "Book a call" : "Get in touch"} <ArrowUpRight />
          </a>
          <a className="button" href="#work">
            See the work <ArrowDown />
          </a>
        </div>
      </div>
      <img
        className="portrait"
        width="228"
        height="228"
        src="/images/shrey.jpg"
        alt="Shrey Jariwala"
      />
    </section>
  );
}
