# Go Fish — CSC 401 Final Project

A browser-based Go Fish card game built with React, TypeScript, and Vite.

## Play the game

The game uses a standard 52-card deck. Each player starts with seven cards. On your turn, choose a rank that is already in your hand and ask the computer for it. If the computer has cards of that rank, it gives them to you. Otherwise, go fish and draw a card. Collect all four cards of a rank to make a book. The player with the most books wins.

## Run locally

1. Install Node.js.
2. Download or clone this repository.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local address printed by Vite.

## Technology

- React
- TypeScript
- Vite
- GitHub Actions and GitHub Pages

## Card artwork

Card faces and backs are loaded from [Public-Domain-and-CC0-Playing-Cards](https://github.com/AustinGabriel/Public-Domain-and-CC0-Playing-Cards). The source repository identifies its assets as public domain / CC0.

## Deployment

The GitHub Actions workflow in `.github/workflows/deploy.yml` builds the app and deploys the `dist` folder to GitHub Pages when changes are pushed to `main`.

In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.
