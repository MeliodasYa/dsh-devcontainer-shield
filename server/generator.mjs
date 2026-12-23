function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}
export function generate({ input = "image=mcr.microsoft.com/devcontainers/javascript-node:22 port=3000" } = {}) {
  const kv = parseKv(input);
  const image = kv.image || "mcr.microsoft.com/devcontainers/javascript-node:22";
  const port = Number(kv.port || 3000);
  if (image.endsWith(":latest") || !Number.isInteger(port) || port < 1024 || port > 65535) {
    return { ok: false, error: "image must not end with :latest and port must be 1024..65535." };
  }
  const cfg = {
    name: "hardened-dev",
    image,
    remoteUser: "node",
    runArgs: ["--cap-drop=ALL", "--security-opt=no-new-privileges:true"],
    forwardPorts: [port],
    portsAttributes: { [String(port)]: { label: "App", visibility: "private" } },
  };
  return { ok: true, image, port, code: JSON.stringify(cfg, null, 2) + "\n" };
}
