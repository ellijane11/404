// Local preview only. Your host does this job after you deploy.
const http = require("http");
const fs = require("fs");
const path = require("path");

const port = process.env.PORT || 3000;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
};

http.createServer((req, res) => {
  const urlPath = req.url.split("?")[0];
  let file = path.join(__dirname, path.normalize(urlPath === "/" ? "/index.html" : urlPath));
  let status = 200;

  // Anything that is not a real file in this folder gets the 404 page
  const inside = file.startsWith(__dirname + path.sep);
  const hidden = urlPath.includes("/.");
  if (!inside || hidden || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    file = path.join(__dirname, "404.html");
    status = 404;
  }

  res.writeHead(status, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
  res.end(req.method === "HEAD" ? undefined : fs.readFileSync(file));
  console.log(status, req.method, req.url);
}).listen(port, "127.0.0.1", () => console.log(`Preview: http://localhost:${port}`));
