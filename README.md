# dsh-devcontainer-shield

Zero-token DevContainer & GitHub Codespaces security auditor: flags --privileged or docker.sock host mounts inside devcontainer.json, remoteUser:'root', postCreateCommand running curl|sh, read-write host ~/.ssh or ~/.aws bind mounts, and forwarding admin ports with visibility:'public'.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `devcontainer_shield_scan`: Scan devcontainer.json files for --privileged/docker.sock, remoteUser:'root', curl|sh postCreateCommand, rw ~/.ssh/~/.aws mounts, and public port visibility.
- `devcontainer_shield_generate_config`: Generate hardened non-root devcontainer.json with private port attributes from 'image=mcr.microsoft.com/devcontainers/javascript-node:22 port=3000'.

## Develop

```bash
npm run check
```

## License

MIT
