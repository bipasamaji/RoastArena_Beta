// Avatar emoji for each roastable persona. Keys must match the Name field of
// CharacterPool in backend/internal/realtime/roles.go — a character added there
// without an entry here silently falls back to 🔥, so add both together.
//
// Single source of truth: VersusScreen and ChatRoom each used to carry their
// own copy of this map, and they drifted — the Indian characters existed only
// in ChatRoom's, so the versus screen showed 🔥 for all eight of them.

const CHARACTER_EMOJI: Record<string, string> = {
  "Elon Musk": "🚀",
  "Mark Zuckerberg": "🕶️",
  "Steve Jobs": "🍎",
  "Bill Gates": "💻",
  "Donald Trump": "🍊",
  "Kim Jong Un": "🧱",
  "Harry Potter": "⚡",
  "Lord Voldemort": "🐍",
  "Batman": "🦇",
  "The Joker": "🤡",
  "Iron Man": "🤖",
  "Sherlock Holmes": "🔍",
  "Dr. Gregory House": "💊",
  "Barack Obama": "🇺🇸",
  "Gordon Ramsay": "🍳",
  "Guy Fieri": "🔥",
  "Shrek": "👹",
  "Donkey": "🫏",
  "Taylor Swift": "🎤",
  "Kanye West": "👑",
  "Cristiano Ronaldo": "⚽",
  "Lionel Messi": "🐐",
  "SpongeBob": "🧽",
  "Squidward": "🐙",
  "Jeff Bezos": "📦",
  "LeBron James": "🏀",
  "Darth Vader": "⚔️",
  "Luke Skywalker": "🥛",
  "Mario": "🍄",
  "Sonic the Hedgehog": "🦔",
  "Barbie": "💅",
  "Ken": "🐴",
  "Peter Griffin": "🐔",
  "Homer Simpson": "🍩",
  "Goku": "☄️",
  "Vegeta": "👑",
  "Jack Sparrow": "🏴‍☠️",
  "Wolverine": "🐾",
  "Pikachu": "⚡",
  "Dwight Schrute": "🌱",
  "Narendra Modi": "🇮🇳",
  "Salman Khan": "💪",
  "Ravi Kishan": "🥸",
  "Shah Rukh Khan": "🫰",
  "Virat Kohli": "🏏",
  "Amitabh Bachchan": "🎙️",
  "Rakhi Sawant": "🎭",
  "CID Inspector Daya": "🚪",
};

export function getCharacterEmoji(name: string): string {
  return CHARACTER_EMOJI[name] || "🔥";
}
