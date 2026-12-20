# ChatGPT Finder

A **minimalist and lightweight Chrome extension** for finding and jumping to your prompts in ChatGPT.

Until you open the menu, all you see is **one small gray line** halfway down the right-hand side of the screen. The extension uses **about 41 KB of vanilla JavaScript and CSS** across two files and **86 KB in total on disk**. It has no external dependencies, build tools, or background service.

ChatGPT Finder runs locally and never saves or transmits your prompts.

## Installation

1. On GitHub, select **Code → Download ZIP** and extract the archive.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the folder.

## Usage

Hover over the gray line on the right to see your numbered prompts. Click the line to pin the list open.

- **Filter prompts** searches the list. Click a result to jump to it.
- **Load Last 25** lists your 25 most recent prompts.
- **Load All** scans the entire conversation.

Both scans start at the bottom, work upward, and return you to your place when finished or when you click **Stop**. Finder can only index prompts that ChatGPT renders.

## Files Explained

- [`manifest.json`](manifest.json) tells Chrome which scripts to run and where.
- [`finder.js`](finder.js) manages the menu, search, and navigation.
- [`prompt.js`](prompt.js) displays the numbered prompts and highlights matches.
- [`Icons/`](Icons/) contains the extension icons.
- `README.md` covers installation and usage.
