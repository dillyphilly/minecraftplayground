import { useEffect } from "react";
import { Link, Route, Router, Switch, useLocation } from "wouter";
import { Feedback } from "./pages/Feedback";
import { Home } from "./pages/Home";
import { NotFound } from "./pages/NotFound";
import { CircleTool } from "./tools/CircleTool";
import { DomeTool } from "./tools/DomeTool";
import { PictureTool } from "./tools/PictureTool";

const TOOLS = [
  { path: "/circle", name: "Circles", tool: "circle" },
  { path: "/dome", name: "Domes", tool: "dome" },
  { path: "/image", name: "Pictures", tool: "picture" },
];

export function App() {
  return (
    <Router base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <Header />
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/circle" component={CircleTool} />
        <Route path="/dome" component={DomeTool} />
        <Route path="/image" component={PictureTool} />
        <Route path="/feedback" component={Feedback} />
        <Route component={NotFound} />
      </Switch>
      <footer className="footer">
        <p>
          <Link href="/feedback">Send feedback or request a feature</Link>
        </p>
        Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
      </footer>
    </Router>
  );
}

function Header() {
  const [path] = useLocation();
  // Braces matter: newer browsers return a promise from scrollTo, which React would try to call.
  useEffect(() => {
    scrollTo(0, 0);
  }, [path]);
  return (
    <header className="header">
      <Link href="/" className="brand" aria-label="Minecraft Playground home">
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width="36" height="36" />
        <span>Minecraft Playground</span>
      </Link>
      <nav aria-label="Tools">
        {TOOLS.map(({ path: href, name, tool }) => (
          <Link
            key={href}
            href={href}
            data-tool={tool}
            aria-current={path.replace(/\/$/, "") === href ? "page" : undefined}
          >
            {name}
          </Link>
        ))}
      </nav>
    </header>
  );
}
