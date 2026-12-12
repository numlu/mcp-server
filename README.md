# Supercraft Game Servers for MCP

Connect an assistant to [Supercraft](https://supercraft.host/ai/) to compare hosting plans, check if your server is running or investigate why your friends cannot join. This repository contains the registry manifest and setup guide for the hosted service.

## Connect

Add **Supercraft** as a remote MCP server in a client that supports Streamable HTTP and sessions. Paste this URL into the connector field.

```text
https://claws.supercraft.host/mcp
```

In Claude, open **Customize → Connectors** and add a custom connector. For Claude Code or Codex CLI, run the matching command.

```sh
# Claude Code
claude mcp add --transport http supercraft https://claws.supercraft.host/mcp

# Codex CLI
codex mcp add supercraft --url https://claws.supercraft.host/mcp
```

For Gemini CLI, install the extension from this repository. It registers the same remote server and keeps tool confirmations enabled.

```sh
gemini extensions install https://github.com/supercraft-host/mcp-server
```

Start a new chat and ask “Which games does Supercraft host?” The assistant can use `list_games` without signing in. The endpoint accepts MCP requests over HTTP POST. Opening it as an ordinary web page can return HTTP 405.

## Plan a game night

### [Palworld](https://supercraft.host/palworld-server-hosting/)

> Eight friends in Germany want to share a world. Compare the monthly Palworld plans and available regions. Show the price, currency and billing period before I choose.

### [Project Zomboid](https://supercraft.host/project-zomboid-server-hosting/)

> We have six players and a list of Workshop mods. Compare Project Zomboid plans for a private server. Tell me which requirements I should check with the mod authors.

The assistant can read plan details with `get_game` and available locations with `list_regions`. After you choose a plan and billing period, `buy_server` creates a private checkout link. You review the renewal terms and pay in your own browser. Confirm access separately on Supercraft if you want this assistant to help install the game.

## Work with an existing server

Ask the assistant to sign you in. Open the link in your browser and approve only a request you started. Return to the same chat and ask it to finish signing in. Try the following.

> Find my server, check its status, and summarize the last 50 log lines. Ask me before restarting it or making changes.

The default connection can read private server data and start, stop or restart a server after sign-in. It can also install a game on an empty server. A connection check can restart a server and open a support ticket with your consent. Ask the assistant to call `sign_out` when you finish.

Keep checkout links, sign-in links, passwords and logs private. Use a trusted client and a private conversation. Review the [privacy policy](https://supercraft.host/privacy-policy/) before connecting.

For integrations using REST, see the [API guide](https://claws.supercraft.host/documentation-for-agents/getting-started.md).
