import { useLayoutEffect } from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import ProjectGrid from "./components/ProjectGrid";
import Toolbelt from "./components/Toolbelt";
import CurrentlyCurious from "./components/CurrentlyCurious";
import Contact from "./components/Contact";
import Footer from "./components/Footer";

function App() {
  // On a direct visit from a tool the browser can look for the anchor
  // before React has mounted its target.
  useLayoutEffect(() => {
    const target = document.getElementById(location.hash.slice(1));
    target?.scrollIntoView({ behavior: "instant" });
  }, []);

  return (
    <div id="top" className="min-h-screen">
      <Header />
      <main>
        <Hero />
        <ProjectGrid />
        <Toolbelt />
        <CurrentlyCurious />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}

export default App;
