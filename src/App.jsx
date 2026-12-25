import Hero from "./components/Hero";
import Tools from "./components/Tools";
import { Story, Work } from "./components/Work";
import Experience from "./components/Experience";
import Toolbelt from "./components/Toolbelt";
import Contact from "./components/Contact";
import Header from "./components/Header";
import Footer from "./components/Footer";

function Profile({ full = false }) {
  return (
    <div className="page-width background-grid">
      <Experience full={full} />
      <Toolbelt full={full} />
    </div>
  );
}

export default function App({ path, item, dates }) {
  return (
    <>
      <Header path={path} />
      <main id="top">
        {path === "/" ? (
          <>
            <Hero />
            <Tools dates={dates} />
            <Work />
            <Profile />
            <Contact />
          </>
        ) : path === "/resume/" ? (
          <>
            <div className="page-width resume">
              <h1>Shrey Jariwala</h1>
              <p>Business analyst · Toronto, Canada</p>
              <div className="actions">
                <a className="button" href="/#work">
                  Selected work
                </a>
                <a className="button primary" href="/#contact">
                  Get in touch
                </a>
              </div>
            </div>
            <Profile full />
          </>
        ) : item ? (
          <Story item={item} />
        ) : (
          <div className="resume page-width">
            <h1>Page not found</h1>
            <p>
              Try the <a href="/#tools">tools</a> or{" "}
              <a href="/#work">selected work</a>.
            </p>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
