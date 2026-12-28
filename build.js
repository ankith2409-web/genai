const fs = require("node:fs");
const path = require("node:path");
const target = path.join(__dirname, "dist");
fs.mkdirSync(target, { recursive: true });
for (const file of ["index.html", "style.css", "app.js", "engine.js"]) {
  fs.copyFileSync(path.join(__dirname, file), path.join(target, file));
}
fs.cpSync(path.join(__dirname, "assets"), path.join(target, "assets"), { recursive: true });
console.log("Static site built in dist/");
