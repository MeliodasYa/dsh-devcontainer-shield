import path from "node:path";

const EXTS = new Set([".cfg", ".conf", ".vcl", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".json", ".yml", ".yaml", ".sh", ".nix", ".bazel", ".bzl", ".gitconfig"]);
const BASENAMES = new Set(["haproxy.cfg", "traefik.yml", "default.vcl", "turnserver.conf", ".npmrc", ".gitconfig", "build", "build.bazel", "workspace", "module.bazel", "devcontainer.json", "renovate.json"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  const base = path.basename(norm);
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js") || base === "package-lock.json" || base === "last-scan.json") return false;
  if (BASENAMES.has(base)) return true;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext, fileLabel = "") {
  let src = String(text || "");
  const base = path.basename(String(fileLabel || "").toLowerCase());
  const hashComment = ext === ".cfg" || ext === ".conf" || ext === ".yml" || ext === ".yaml" || ext === ".sh" || ext === ".nix" || ext === ".bazel" || ext === ".bzl" || base === ".npmrc" || base === ".gitconfig" || base === "build" || base === "workspace";
  if (!hashComment) src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => (hashComment ? line.replace(/(^|\s)#.*$/, "$1") : line.replace(/(^|[^:"'\\])\/\/.*$/, "$1")));
}

export function scanText(rawText, fileLabel = ".devcontainer/devcontainer.json") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext, fileLabel);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };
  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;
    if (/--privileged|\/var\/run\/docker\.sock/.test(code)) {
      push("DEVC_PRIVILEGED_OR_DOCKER_SOCK", "CRITICAL", i, 0,
        "Granting --privileged or mounting host docker.sock gives the devcontainer full root access to the host.",
        "Drop --privileged and avoid host docker.sock mounts.");
    }
    if (/["']remoteUser["']\s*:\s*["']root["']/.test(code)) {
      push("DEVC_REMOTE_USER_ROOT", "MEDIUM", i, 0,
        "Running devcontainer as remoteUser: 'root' expands blast radius for compromised dev tools/npm hooks.",
        "Use a non-root user such as 'vscode' or 'node'.");
    }
    if (/post(?:Create|Start)Command/.test(code) && /(?:curl|wget)[^"]*\|[^"]*(?:sh|bash)/.test(code)) {
      push("DEVC_POST_CREATE_CURL_PIPE_SH", "CRITICAL", i, 0,
        "Executing curl|sh inside postCreateCommand runs unverified remote code automatically on container open.",
        "Install pinned packages via Dockerfile layers with verified checksums.");
    }
    if (/(?:\.ssh|\.aws|\.gnupg)/.test(code) && /mounts|source=/i.test(lines.slice(Math.max(0, i - 2), i + 2).join(" ")) && !/readonly|:ro\b/.test(code)) {
      push("DEVC_HOST_SSH_OR_AWS_RW_MOUNT", "CRITICAL", i, 0,
        "Mounting host ~/.ssh or ~/.aws read-write into a devcontainer lets untrusted repo scripts steal or alter keys.",
        "Use SSH agent forwarding or avoid mounting host credential directories.");
    }
    if (/["']visibility["']\s*:\s*["']public["']/.test(code)) {
      push("DEVC_PUBLIC_FORWARDED_PORT", "HIGH", i, 0,
        "Forwarding devcontainer ports with visibility: 'public' exposes unauthenticated dev servers to the internet.",
        "Keep portsAttributes visibility set to 'private'.");
    }
  }
  return findings;
}
