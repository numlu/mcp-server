# Supercraft Game Servers for MCP

Connect an assistant to [Supercraft](https://supercraft.host/ai/) to compare hosting plans, check if your server is running or investigate why your friends cannot join. This repository contains the registry manifest and setup guide for the hosted service.

[Compare Project Zomboid mods](https://tools.supercraft.host/game-tools#zomboid) · [Check a Palworld backup](https://tools.supercraft.host/game-tools#palworld) · [Download the offline skills](https://tools.supercraft.host/game-tools/skills.zip)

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
gemini extensions install https://github.com/numlu/mcp-server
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

## Local game diagnostics

The separate `game-tools/` package works without a hosting account. [Download the offline HTML](https://tools.supercraft.host/game-tools/offline) and open it in your browser or use Node 18 or newer with copies of your local files.

The Claude Code and Cursor plugin manifests in this repository load just the two game diagnostics. They do not connect to your hosting account. In Claude Code 2.1.275 or later, install from the Supercraft marketplace.

```text
/plugin install supercraft-game-tools --marketplace numlu/mcp-server
```

To try it for one session, open a copy of the repository in a terminal and run this command.

```sh
claude --plugin-dir .
```

Ask “Compare the WorkshopItems, Mods and Map lines in reference.ini and friend.ini. What’s missing on the friend’s side?” For Palworld, work on a copy of the save folder and ask “Does this folder contain an empty Level.sav or a world without player files?” Keep the original save untouched.

With the Skills CLI, choose which diagnostic to install and which agent to use. Check the [skill scripts](game-tools/skills) first.

```sh
npx skills add numlu/mcp-server --skill pz-mod-doctor
npx skills add numlu/mcp-server --skill palworld-world-rescue
```

To run the same checks from a local checkout, use the commands below.

```sh
python3 preview.py /tmp
node game-tools/skills/pz-mod-doctor/scripts/check.cjs server.ini friend.ini
node game-tools/skills/palworld-world-rescue/scripts/check.cjs /path/to/WorldCopy
node --test tests/game-tools.test.cjs
```

Open `/tmp/supercraft-game-tools.html` to try the example, compare two presets, add the matching build’s mod.info files or select a copied world folder. The browser never sends the files. A matching save length does not prove a world can load. Never overwrite your only copy.

For a **public** Steam Workshop collection, the optional separate command sends just the collection ID to Steam and compares returned Workshop keys locally. No mod IDs or dependencies are guessed from collection order.

```sh
node collection.cjs 3725160942 server.ini
```

The generated skills ZIP excludes the Steam adapter, hosting endpoint, credentials, purchasing tools and this README.
