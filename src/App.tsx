import { useState } from "react";

type Suit = "hearts" | "diamonds" | "clubs" | "spades";
type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";
type Card = { id: number; rank: Rank; suit: Suit };

const ranks: Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const suits: Suit[] = ["hearts", "diamonds", "clubs", "spades"];

function makeDeck(): Card[] {
  const deck: Card[] = [];
  let id = 0;
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({ id, rank, suit });
      id += 1;
    }
  }
  return deck;
}

function shuffleCards(cards: Card[]): Card[] {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const randomIndex = Math.floor(Math.random() * (i + 1));
    const temporaryCard = shuffled[i];
    shuffled[i] = shuffled[randomIndex];
    shuffled[randomIndex] = temporaryCard;
  }
  return shuffled;
}

function getCardImage(card: Card): string {
  const rankNames: Record<Rank, string> = {
    A: "ace", "2": "2", "3": "3", "4": "4", "5": "5", "6": "6",
    "7": "7", "8": "8", "9": "9", "10": "10", J: "jack", Q: "queen", K: "king"
  };
  const fileName = rankNames[card.rank] + " of " + card.suit + ".png";
  return "https://raw.githubusercontent.com/AustinGabriel/Public-Domain-and-CC0-Playing-Cards/f433681a3fe42708105a73def58f1105f7e92bff/png%20cards/" + encodeURIComponent(fileName);
}

function App() {
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [computerHand, setComputerHand] = useState<Card[]>([]);
  const [deck, setDeck] = useState<Card[]>([]);
  const [playerBooks, setPlayerBooks] = useState<Rank[]>([]);
  const [computerBooks, setComputerBooks] = useState<Rank[]>([]);
  const [message, setMessage] = useState("Press New Game to shuffle and deal the cards.");
  const [started, setStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [busy, setBusy] = useState(false);

  function collectBooks(hand: Card[]): { hand: Card[]; books: Rank[] } {
    let remainingCards = [...hand];
    const newBooks: Rank[] = [];
    for (const rank of ranks) {
      const matchingCards = remainingCards.filter((card) => card.rank === rank);
      if (matchingCards.length === 4) {
        newBooks.push(rank);
        remainingCards = remainingCards.filter((card) => card.rank !== rank);
      }
    }
    return { hand: remainingCards, books: newBooks };
  }

  function finishIfNeeded(pBooks: Rank[], cBooks: Rank[], pHand: Card[], cHand: Card[], cardsLeft: Card[]) {
    if (pBooks.length + cBooks.length === 13 || (pHand.length === 0 && cHand.length === 0 && cardsLeft.length === 0)) {
      setGameOver(true);
      if (pBooks.length > cBooks.length) setMessage("You win! Great job collecting " + pBooks.length + " books!");
      else if (cBooks.length > pBooks.length) setMessage("The computer wins this time. Try another round!");
      else setMessage("It's a tie! You both collected " + pBooks.length + " books.");
      return true;
    }
    return false;
  }

  function startGame() {
    const shuffled = shuffleCards(makeDeck());
    const player = shuffled.slice(0, 7);
    const computer = shuffled.slice(7, 14);
    const drawPile = shuffled.slice(14);
    setPlayerHand(player);
    setComputerHand(computer);
    setDeck(drawPile);
    setPlayerBooks([]);
    setComputerBooks([]);
    setStarted(true);
    setGameOver(false);
    setBusy(false);
    setMessage("Your turn! Choose a rank from your hand and ask the computer.");
  }

  function drawOne(cards: Card[]): { drawn: Card[]; rest: Card[] } {
    if (cards.length === 0) return { drawn: [], rest: cards };
    return { drawn: [cards[0]], rest: cards.slice(1) };
  }

  function computerTurn(pHand: Card[], cHand: Card[], cards: Card[], pBooks: Rank[], cBooks: Rank[]) {
    if (cHand.length === 0 && cards.length > 0) {
      const draw = drawOne(cards);
      cHand = [...cHand, ...draw.drawn];
      cards = draw.rest;
    }
    if (cHand.length === 0) {
      finishIfNeeded(pBooks, cBooks, pHand, cHand, cards);
      setBusy(false);
      return;
    }

    const possibleRanks = Array.from(new Set(cHand.map((card) => card.rank)));
    const askedRank = possibleRanks[Math.floor(Math.random() * possibleRanks.length)];
    const matches = pHand.filter((card) => card.rank === askedRank);
    let nextComputerHand = [...cHand];
    let nextPlayerHand = [...pHand];
    let nextMessage = "The computer asks you for " + askedRank + "s.";

    if (matches.length > 0) {
      nextPlayerHand = nextPlayerHand.filter((card) => card.rank !== askedRank);
      nextComputerHand = [...nextComputerHand, ...matches];
      nextMessage += " You had " + matches.length + "! The computer gets them.";
    } else {
      const draw = drawOne(cards);
      cards = draw.rest;
      nextComputerHand = [...nextComputerHand, ...draw.drawn];
      nextMessage += " You say Go Fish!";
      if (draw.drawn.length > 0) nextMessage += " The computer draws a card.";
    }

    const collected = collectBooks(nextComputerHand);
    nextComputerHand = collected.hand;
    const nextComputerBooks = [...cBooks, ...collected.books];
    if (collected.books.length > 0) nextMessage += " The computer completed a book of " + collected.books.join(", ") + "s!";

    setPlayerHand(nextPlayerHand);
    setComputerHand(nextComputerHand);
    setDeck(cards);
    setComputerBooks(nextComputerBooks);
    setPlayerBooks(pBooks);
    if (!finishIfNeeded(pBooks, nextComputerBooks, nextPlayerHand, nextComputerHand, cards)) {
      setMessage(nextMessage + " Your turn!");
    }
    setBusy(false);
  }

  function askForRank(rank: Rank) {
    if (!started || gameOver || busy) return;
    setBusy(true);
    const matches = computerHand.filter((card) => card.rank === rank);
    let nextPlayerHand = [...playerHand];
    let nextComputerHand = [...computerHand];
    let nextDeck = [...deck];
    let nextMessage = "You ask for " + rank + "s.";

    if (matches.length > 0) {
      nextComputerHand = nextComputerHand.filter((card) => card.rank !== rank);
      nextPlayerHand = [...nextPlayerHand, ...matches];
      nextMessage += " The computer gives you " + matches.length + " card(s)!";
    } else {
      const draw = drawOne(nextDeck);
      nextDeck = draw.rest;
      nextPlayerHand = [...nextPlayerHand, ...draw.drawn];
      nextMessage += " Go Fish!";
      if (draw.drawn.length > 0) nextMessage += " You drew a card.";
      else nextMessage += " The draw pile is empty.";
    }

    const collected = collectBooks(nextPlayerHand);
    nextPlayerHand = collected.hand;
    const nextPlayerBooks = [...playerBooks, ...collected.books];
    if (collected.books.length > 0) nextMessage += " You completed a book of " + collected.books.join(", ") + "s!";

    setPlayerHand(nextPlayerHand);
    setComputerHand(nextComputerHand);
    setDeck(nextDeck);
    setPlayerBooks(nextPlayerBooks);
    if (finishIfNeeded(nextPlayerBooks, computerBooks, nextPlayerHand, nextComputerHand, nextDeck)) {
      setBusy(false);
      return;
    }
    setMessage(nextMessage);
    window.setTimeout(() => computerTurn(nextPlayerHand, nextComputerHand, nextDeck, nextPlayerBooks, computerBooks), 900);
  }

  const playerRanks = ranks.filter((rank) => playerHand.some((card) => card.rank === rank));
  const backImage = "https://raw.githubusercontent.com/AustinGabriel/Public-Domain-and-CC0-Playing-Cards/f433681a3fe42708105a73def58f1105f7e92bff/png%20cards/card%20back%20blue.png";

  return (
    <main className="page-shell">
      <header className="topbar">
        <div className="brand-mark">♠</div>
        <div><p className="eyebrow">A CLASSIC CARD GAME</p><h1>Go Fish!</h1></div>
        <button className="new-game top-button" onClick={startGame}>New game</button>
      </header>

      <section className="game-table">
        <div className="table-heading">
          <div><span className="eyebrow light">YOUR OPPONENT</span><h2>Computer</h2></div>
          <div className="score-pill">Books <strong>{computerBooks.length}</strong></div>
        </div>
        <div className="opponent-cards" aria-label="Computer's hidden cards">
          {computerHand.slice(0, 10).map((card) => <img key={card.id} className="back-card" src={backImage} alt="Face-down card" />)}
          {computerHand.length > 10 && <span className="extra-cards">+{computerHand.length - 10}</span>}
          {started && computerHand.length === 0 && <p className="empty-hand">No cards in hand</p>}
        </div>

        <div className="table-center">
          <div className="pile">
            <span className="pile-label">DRAW PILE</span>
            {deck.length > 0 ? <div className="deck-stack"><img src={backImage} alt="Card back" /><span>{deck.length}</span></div> : <div className="empty-pile">Empty</div>}
          </div>
          <div className="table-message" role="status"><span className="message-sparkle">✦</span>{message}</div>
          <div className="pile books-pile"><span className="pile-label">YOUR BOOKS</span><strong>{playerBooks.length} / 13</strong></div>
        </div>

        <div className="player-area">
          <div className="player-heading">
            <div><span className="eyebrow light">YOUR HAND</span><h2>You <span className="hand-count">({playerHand.length} cards)</span></h2></div>
            <div className="score-pill">Books <strong>{playerBooks.length}</strong></div>
          </div>
          <div className="hand-cards">
            {playerHand.map((card) => <img key={card.id} className="playing-card" src={getCardImage(card)} alt={card.rank + " of " + card.suit} />)}
            {started && playerHand.length === 0 && <p className="empty-hand">Your hand is empty</p>}
            {!started && <p className="empty-hand">Your cards will appear here after you start.</p>}
          </div>
          <div className="ask-area">
            <div><h3>Ask for a card</h3><p>Choose a rank that you already have in your hand.</p></div>
            <div className="rank-buttons">
              {playerRanks.map((rank) => <button key={rank} className="rank-button" disabled={!started || gameOver || busy} onClick={() => askForRank(rank)}>{rank}</button>)}
              {started && playerRanks.length === 0 && <span className="no-ranks">No ranks to ask for — draw a card on your next turn.</span>}
            </div>
          </div>
        </div>
      </section>

      {gameOver && <section className="result-panel"><div className="trophy">🏆</div><div><h2>Game over!</h2><p>{message}</p></div><button className="new-game" onClick={startGame}>Play again</button></section>}
      <footer><span>Made for CSC 401</span><span>52 cards · 13 books · 1 winner</span></footer>
    </main>
  );
}

export default App;