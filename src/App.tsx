import { useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type Suit = "hearts" | "diamonds" | "clubs" | "spades";
type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";
type Card = { id: number; rank: Rank; suit: Suit };
type Game = {
  roundId: string;
  player: Card[];
  computer: Card[];
  deck: Card[];
  playerBooks: Rank[];
  computerBooks: Rank[];
  turn: "player" | "computer";
  message: string;
  started: boolean;
  finished: boolean;
};

const ranks: Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const suits: Suit[] = ["hearts", "diamonds", "clubs", "spades"];
const rankFiles: Record<Rank, string> = { A: "ace", "2": "2", "3": "3", "4": "4", "5": "5", "6": "6", "7": "7", "8": "8", "9": "9", "10": "10", J: "jack", Q: "queen", K: "king" };
const rankLabels: Record<Rank, string> = { A: "Aces", "2": "2s", "3": "3s", "4": "4s", "5": "5s", "6": "6s", "7": "7s", "8": "8s", "9": "9s", "10": "10s", J: "Jacks", Q: "Queens", K: "Kings" };
const cardBack = "https://raw.githubusercontent.com/AustinGabriel/Public-Domain-and-CC0-Playing-Cards/main/png%20cards/card%20backs/card%20back%20blue.png";

function shuffle(cards: Card[]): Card[] {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function createGame(): Game {
  const cards: Card[] = [];
  let id = 0;
  for (const suit of suits) {
    for (const rank of ranks) {
      cards.push({ id, rank, suit });
      id += 1;
    }
  }
  const deck = shuffle(cards);
  return {
    roundId: window.crypto.randomUUID(),
    player: deck.slice(0, 7),
    computer: deck.slice(7, 14),
    deck: deck.slice(14),
    playerBooks: [],
    computerBooks: [],
    turn: "player",
    message: "Your turn! Choose a rank you have and ask the computer for it.",
    started: true,
    finished: false
  };
}

function imageForCard(card: Card): string {
  const fileName = rankFiles[card.rank] + " of " + card.suit + ".png";
  return "https://raw.githubusercontent.com/AustinGabriel/Public-Domain-and-CC0-Playing-Cards/main/png%20cards/card%20fronts/" + card.suit + "/" + encodeURIComponent(fileName);
}

function collectBooks(hand: Card[], existingBooks: Rank[]) {
  let remaining = [...hand];
  const books = [...existingBooks];
  for (const rank of ranks) {
    if (remaining.filter((card) => card.rank === rank).length === 4 && !books.includes(rank)) {
      remaining = remaining.filter((card) => card.rank !== rank);
      books.push(rank);
    }
  }
  return { hand: remaining, books };
}

function drawCard(deck: Card[], hand: Card[]) {
  if (deck.length === 0) return { deck, hand, card: undefined as Card | undefined };
  const card = deck[0];
  return { deck: deck.slice(1), hand: [...hand, card], card };
}

function finishGame(game: Game): Game {
  const totalBooks = game.playerBooks.length + game.computerBooks.length;
  if (totalBooks === 13 || (game.deck.length === 0 && (game.player.length === 0 || game.computer.length === 0))) {
    let message = "It's a tie!";
    if (game.playerBooks.length > game.computerBooks.length) message = "You win! You collected more books.";
    if (game.computerBooks.length > game.playerBooks.length) message = "The computer wins this round.";
    return { ...game, finished: true, message: message + " Final score: you " + game.playerBooks.length + " — computer " + game.computerBooks.length + "." };
  }
  return game;
}

function CardImage({ card, onClick, disabled }: { card: Card; onClick?: () => void; disabled?: boolean }) {
  return (
    <button className="card-button" onClick={onClick} disabled={disabled || !onClick} aria-label={"Ask for " + rankLabels[card.rank]}>
      <img className="playing-card" src={imageForCard(card)} alt={card.rank + " of " + card.suit} />
    </button>
  );
}

export default function App() {
  const [game, setGame] = useState<Game>({
    roundId: "",
    player: [], computer: [], deck: [], playerBooks: [], computerBooks: [],
    turn: "player", message: "Press New Game to shuffle and deal the cards.", started: false, finished: false
  });
  const [computerThinking, setComputerThinking] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authMessage, setAuthMessage] = useState("");
  const [stats, setStats] = useState<{ games: number; wins: number; losses: number; ties: number; best: number } | null>(null);
  const [saveMessage, setSaveMessage] = useState("");
  const savedRoundIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) setAuthMessage(error.message);
      else setUser(data.session?.user ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !user) {
      setStats(null);
      return;
    }
    const client = supabase;
    let cancelled = false;
    async function loadStats() {
      const { data, error } = await client.from("game_results")
        .select("player_books, outcome")
        .eq("user_id", user!.id);
      if (cancelled) return;
      if (error) {
        setAuthMessage("Couldn't load scores: " + error.message);
        return;
      }
      const rows = data ?? [];
      setStats({
        games: rows.length,
        wins: rows.filter((row) => row.outcome === "win").length,
        losses: rows.filter((row) => row.outcome === "loss").length,
        ties: rows.filter((row) => row.outcome === "tie").length,
        best: Math.max(0, ...rows.map((row) => row.player_books as number))
      });
    }
    void loadStats();
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    if (!supabase || !user || !game.finished || !game.roundId || savedRoundIds.current.has(game.roundId)) return;
    savedRoundIds.current.add(game.roundId);
    const client = supabase;
    const outcome = game.playerBooks.length > game.computerBooks.length ? "win" :
      game.playerBooks.length < game.computerBooks.length ? "loss" : "tie";
    const playerBooks = game.playerBooks.length;
    setSaveMessage("Saving your result...");
    void (async () => {
      const { error } = await client.from("game_results").insert({
        user_id: user.id,
        player_books: playerBooks,
        computer_books: game.computerBooks.length,
        outcome
      });
      if (error) {
        setSaveMessage("Result wasn't saved: " + error.message);
        return;
      }
      setSaveMessage("Result saved to your account!");
      setStats((previous) => previous ? ({
        games: previous.games + 1,
        wins: previous.wins + (outcome === "win" ? 1 : 0),
        losses: previous.losses + (outcome === "loss" ? 1 : 0),
        ties: previous.ties + (outcome === "tie" ? 1 : 0),
        best: Math.max(previous.best, playerBooks)
      }) : previous);
    })();
  }, [game, user]);

  async function signIn() {
    if (!supabase) {
      setAuthMessage("GitHub login needs a Supabase project configured first. You can still play as a guest.");
      return;
    }
    setAuthMessage("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: window.location.origin + import.meta.env.BASE_URL }
    });
    if (error) setAuthMessage(error.message);
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setAuthMessage(error.message);
    else setAuthMessage("");
  }

  const playerRanks = useMemo(
    () => ranks.filter((rank) => game.player.some((card) => card.rank === rank)),
    [game.player]
  );

  function startGame() {
    setComputerThinking(false);
    setSaveMessage("");
    setGame(createGame());
  }

  function askForRank(rank: Rank) {
    if (!game.started || game.finished || game.turn !== "player" || computerThinking) return;
    const matches = game.computer.filter((card) => card.rank === rank);
    if (matches.length > 0) {
      const computer = game.computer.filter((card) => card.rank !== rank);
      const collected = collectBooks([...game.player, ...matches], game.playerBooks);
      const next = finishGame({
        ...game,
        player: collected.hand,
        computer,
        playerBooks: collected.books,
        message: "Yes! The computer had " + matches.length + " " + rankLabels[rank] + ". You get another turn!",
        turn: "player"
      });
      setGame(next);
    } else {
      const drawn = drawCard(game.deck, game.player);
      const collected = collectBooks(drawn.hand, game.playerBooks);
      const drewRequestedRank = drawn.card?.rank === rank;
      const next = finishGame({
        ...game,
        deck: drawn.deck,
        player: collected.hand,
        playerBooks: collected.books,
        turn: drewRequestedRank ? "player" : "computer",
        message: drawn.card
          ? "Go fish! You drew a " + drawn.card.rank + " of " + drawn.card.suit + "." + (drewRequestedRank ? " You drew the rank you asked for, so you go again!" : " The computer's turn.")
          : "Go fish! The draw pile is empty. The computer's turn."
      });
      setGame(next);
    }
  }

  useEffect(() => {
    if (!game.started || game.finished || game.turn !== "computer") return;
    setComputerThinking(true);
    const timer = window.setTimeout(() => {
      setGame((current) => {
        if (current.finished || current.turn !== "computer") return current;

        let computerHand = [...current.computer];
        let deck = [...current.deck];
        let playerHand = [...current.player];
        if (computerHand.length === 0 && deck.length > 0) {
          const drawn = drawCard(deck, computerHand);
          deck = drawn.deck;
          computerHand = drawn.hand;
        }

        if (computerHand.length === 0) {
          return finishGame({ ...current, deck, turn: "player", message: "The computer cannot draw any more cards. Your turn!" });
        }

        const choices = ranks.filter((rank) => computerHand.some((card) => card.rank === rank));
        const askedRank = choices[Math.floor(Math.random() * choices.length)];
        const matches = playerHand.filter((card) => card.rank === askedRank);

        if (matches.length > 0) {
          playerHand = playerHand.filter((card) => card.rank !== askedRank);
          computerHand = [...computerHand, ...matches];
          const collected = collectBooks(computerHand, current.computerBooks);
          computerHand = collected.hand;
          const next = finishGame({
            ...current,
            player: playerHand,
            computer: computerHand,
            deck,
            computerBooks: collected.books,
            turn: "computer",
            message: "The computer asked for " + rankLabels[askedRank] + " and took " + matches.length + " card(s). It gets another turn."
          });
          return next;
        }

        const drawn = drawCard(deck, computerHand);
        deck = drawn.deck;
        computerHand = drawn.hand;
        const drewRequestedRank = drawn.card?.rank === askedRank;
        const collected = collectBooks(computerHand, current.computerBooks);
        computerHand = collected.hand;
        return finishGame({
          ...current,
          player: playerHand,
          computer: computerHand,
          deck,
          computerBooks: collected.books,
          turn: drewRequestedRank ? "computer" : "player",
          message: "The computer asked for " + rankLabels[askedRank] + ". You did not have any, so it went fish." + (drewRequestedRank ? " It drew the rank it asked for and goes again!" : " Your turn!")
        });
      });
      setComputerThinking(false);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [game]);

  useEffect(() => {
    if (!game.started || game.finished || game.turn !== "player" || game.player.length > 0 || game.deck.length === 0) return;
    const timer = window.setTimeout(() => {
      setGame((current) => {
        if (current.finished || current.turn !== "player" || current.player.length > 0 || current.deck.length === 0) return current;
        const drawn = drawCard(current.deck, current.player);
        return finishGame({
          ...current,
          deck: drawn.deck,
          player: drawn.hand,
          message: "Your hand was empty, so you drew a card. Your turn!"
        });
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [game]);

  const computerBacks = Math.min(game.computer.length, 10);

  return (
    <main className="page-shell">
      <header className="topbar">
        <div className="brand-mark">♠</div>
        <div><p className="eyebrow">A CLASSIC CARD GAME</p><h1>Go Fish!</h1></div>
        <div className="top-actions">
          {user ? (
            <div className="account-actions">
              <span className="signed-in-as">Signed in: {user.user_metadata?.user_name || user.user_metadata?.preferred_username || user.email || "Player"}</span>
              <button className="login-button" onClick={signOut}>Sign out</button>
            </div>
          ) : (
            <button className="login-button" onClick={signIn}>Sign in with GitHub</button>
          )}
          <button className="new-game top-button" onClick={startGame}>New game ↻</button>
        </div>
      </header>

      {authMessage && <p className="auth-message" role="alert">{authMessage}</p>}
      <section className="score-strip">
        <div className="score-item"><span className="score-icon">♡</span><div><small>YOUR BOOKS</small><strong>{game.playerBooks.length}</strong></div></div>
        <div className="score-divider" />
        <div className="score-item"><span className="score-icon computer-icon">♠</span><div><small>COMPUTER BOOKS</small><strong>{game.computerBooks.length}</strong></div></div>
        <div className="deck-count">▤ {game.deck.length} cards in the pond</div>
      </section>

      {user && stats && (
        <section className="account-stats" aria-label="Your saved game statistics">
          <strong>My saved games</strong>
          <span>Played: {stats.games}</span>
          <span>Wins: {stats.wins}</span>
          <span>Losses: {stats.losses}</span>
          <span>Ties: {stats.ties}</span>
          <span>Best books: {stats.best}</span>
        </section>
      )}
      <section className="game-table">
        <div className="opponent-area">
          <div className="player-label"><span className="avatar computer-avatar">🤖</span><div><strong>Computer</strong><small>{game.started ? game.computer.length + " cards" : "Waiting to play"}</small></div></div>
          <div className="hidden-hand">
            {Array.from({ length: computerBacks }, (_, index) => <div className="back-card" key={index} style={{ transform: "rotate(" + ((index - (computerBacks - 1) / 2) * 3) + "deg)" }}><img src={cardBack} alt="Face-down card" /></div>)}
            {game.computer.length > computerBacks && <span className="extra-cards">+{game.computer.length - computerBacks}</span>}
          </div>
          <div className="books-row"><span>COMPUTER BOOKS</span>{game.computerBooks.length ? game.computerBooks.map((rank) => <b key={rank}>{rank}</b>) : <i>None yet</i>}</div>
        </div>

        <div className="message-bar" role="status">
          <span className="message-dot" />
          <p>{computerThinking ? "The computer is thinking..." : game.message}</p>
        </div>

        <div className="player-area">
          <div className="hand-heading">
            <div className="player-label"><span className="avatar player-avatar">☺</span><div><strong>Your hand</strong><small>{game.started ? game.player.length + " cards" : "Start a new game"}</small></div></div>
            <span className="hint">{game.turn === "player" && game.started && !game.finished ? "Choose a rank below" : "Wait for your turn"}</span>
          </div>
          <div className="player-hand">
            {game.player.map((card) => <CardImage key={card.id} card={card} disabled={game.turn !== "player" || game.finished || computerThinking} onClick={() => askForRank(card.rank)} />)}
            {game.started && game.player.length === 0 && <p className="empty-hand">Your hand is empty. Drawing a card...</p>}
            {!game.started && <p className="empty-hand">Your cards will appear here when you start.</p>}
          </div>
          <div className="ask-panel">
            <div><strong>Ask for a rank</strong><small>You can only ask for a rank already in your hand.</small></div>
            <div className="rank-buttons">
              {playerRanks.map((rank) => <button key={rank} disabled={game.turn !== "player" || game.finished || computerThinking} onClick={() => askForRank(rank)}>{rank}</button>)}
            </div>
          </div>
          <div className="books-row player-books"><span>YOUR BOOKS</span>{game.playerBooks.length ? game.playerBooks.map((rank) => <b key={rank}>{rank}</b>) : <i>No books yet — collect four of a kind!</i>}</div>
        </div>
      </section>

      {game.finished && <section className="end-panel"><div className="trophy">🏆</div><div><h2>Game complete!</h2><p>{game.message}</p>{user ? <p role="status">{saveMessage}</p> : <p>Guest game — sign in with GitHub to save future scores.</p>}</div><button className="primary-button" onClick={startGame}>Play again</button></section>}

      <footer><p>Made for CSC 401 · Card artwork: <a href="https://github.com/AustinGabriel/Public-Domain-and-CC0-Playing-Cards" target="_blank" rel="noreferrer">Public Domain & CC0 Playing Cards</a></p><span>♣ ♥ ♠ ♦</span></footer>
    </main>
  );
}
