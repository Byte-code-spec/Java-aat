import fs from "node:fs";
import path from "node:path";

const srcDir = path.resolve("src/main/webapp");
const distDir = path.resolve("dist");

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

const staticFiles = ["index.html", "style.css", "jsp-style.css", "script.js"];
for (const file of staticFiles) {
  const srcPath = path.join(srcDir, file);
  if (fs.existsSync(srcPath)) {
    fs.copyFileSync(srcPath, path.join(distDir, file));
  }
}

const imagesSrc = path.join(srcDir, "images");
if (fs.existsSync(imagesSrc)) {
  fs.cpSync(imagesSrc, path.join(distDir, "images"), { recursive: true });
}

console.log("Built static assets into dist/");
