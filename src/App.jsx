import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import RouteMetadata from "./components/RouteMetadata";
import Resume from "./pages/Resume";
import NotFound from "./pages/NotFound";
import { ThemeProvider } from "./context/ThemeContext";
import { registerCopyAttribution } from "./lib/copyAttribution";
import { BLOG_URL } from "./lib/domain-utils";
import { MINECRAFT_URL } from "./lib/site-urls";

import { installImageStates } from "./lib/image-states";
import "./image-states.css";

function BlogRedirect() {
  React.useEffect(() => {
    window.location.replace(BLOG_URL);
  }, []);

  return <p style={{ padding: 40 }}>Opening the <a href={BLOG_URL}>blog</a>…</p>;
}

function MinecraftRedirect() {
  React.useEffect(() => {
    window.location.replace(MINECRAFT_URL);
  }, []);

  return <p style={{ padding: 40 }}>Opening the <a href={MINECRAFT_URL}>Minecraft portfolio</a>…</p>;
}

export function AppContent() {
  React.useEffect(() => installImageStates(), []);
  React.useEffect(() => {
    return registerCopyAttribution();
  }, []);

  return (
    <>
        <RouteMetadata />
        <div className="App">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/resume" element={<Resume />} />
            <Route path="/blogs" element={<BlogRedirect />} />
            <Route path="/minecraft/*" element={<MinecraftRedirect />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
    </>
  );
}

function App() {
  return <ThemeProvider><Router><AppContent /></Router></ThemeProvider>;
}

export default App;
