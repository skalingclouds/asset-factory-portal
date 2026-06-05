import { createRequire } from "module";

const require = createRequire(import.meta.url);

export default async function handler(req, res) {
  const server = require("../dist/index.cjs");
  await server.appReady;
  return server.app(req, res);
}
