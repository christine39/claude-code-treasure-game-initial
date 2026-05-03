import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Button } from './components/ui/button';
import closedChest from './assets/treasure_closed.png';
import keyCursor from './assets/key.png';
import treasureChest from './assets/treasure_opened.png';
import skeletonChest from './assets/treasure_opened_skeleton.png';
import chestOpenSound from './audios/chest_open.mp3';
import evilLaughSound from './audios/chest_open_with_evil_laugh.mp3';
import { useAuth } from './contexts/AuthContext';
import { AuthModal } from './components/AuthModal';

interface Box {
  id: number;
  isOpen: boolean;
  hasTreasure: boolean;
}

export default function App() {
  const { user, isGuest, logout, playAsGuest, saveScore, fetchScores } = useAuth();
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [score, setScore] = useState(0);
  const [gameEnded, setGameEnded] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'signin' | 'signup'>('signin');
  const [scoreHistory, setScoreHistory] = useState<{ score: number; played_at: string }[]>([]);

  const initializeGame = () => {
    const treasureBoxIndex = Math.floor(Math.random() * 3);
    const newBoxes: Box[] = Array.from({ length: 3 }, (_, index) => ({
      id: index,
      isOpen: false,
      hasTreasure: index === treasureBoxIndex,
    }));
    setBoxes(newBoxes);
    setScore(0);
    setGameEnded(false);
    setCountdown(null);
    setScoreHistory([]);
  };

  useEffect(() => {
    initializeGame();
  }, []);

  // When treasure is found: save score then start countdown
  useEffect(() => {
    if (!gameEnded) return;
    if (user) {
      saveScore(score).then(() => fetchScores().then(setScoreHistory));
    }
    setCountdown(3);
  }, [gameEnded]); // score and user are stable at the moment gameEnded flips

  // Countdown tick → auto-start next round at 0
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      initializeGame();
      return;
    }
    const id = setTimeout(() => setCountdown(c => (c ?? 1) - 1), 1000);
    return () => clearTimeout(id);
  }, [countdown]);

  const openBox = (boxId: number) => {
    if (gameEnded) return;
    setBoxes(prevBoxes => {
      const updatedBoxes = prevBoxes.map(box => {
        if (box.id === boxId && !box.isOpen) {
          new Audio(box.hasTreasure ? chestOpenSound : evilLaughSound).play();
          const newScore = box.hasTreasure ? score + 150 : score - 50;
          setScore(newScore);
          // End the round the moment treasure is found
          if (box.hasTreasure) setGameEnded(true);
          return { ...box, isOpen: true };
        }
        return box;
      });
      return updatedBoxes;
    });
  };

  function openAuth(tab: 'signin' | 'signup') {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }

  const isLanding = !user && !isGuest;

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-amber-100 flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center px-6 py-3 bg-amber-200/60 border-b border-amber-300">
        <span className="text-amber-900 font-medium">🏴‍☠️ Treasure Hunt</span>
        {user ? (
          <div className="flex items-center gap-3">
            <span className="text-amber-800 text-sm">{user.email}</span>
            <Button variant="outline" size="sm" onClick={logout}>Sign Out</Button>
          </div>
        ) : isGuest ? (
          <div className="flex items-center gap-3">
            <span className="text-amber-700 text-sm">Playing as Guest</span>
            <Button variant="outline" size="sm" onClick={() => openAuth('signin')}>Sign In</Button>
          </div>
        ) : null}
      </div>

      {/* Landing overlay */}
      {isLanding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-amber-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 flex flex-col items-center gap-6 w-80">
            <h2 className="text-2xl font-bold text-amber-900">🏴‍☠️ Treasure Hunt</h2>
            <p className="text-amber-700 text-center text-sm">
              Sign in to save your scores, or play as a guest!
            </p>
            <div className="flex flex-col gap-3 w-full">
              <Button
                className="w-full bg-amber-600 hover:bg-amber-700 text-white"
                onClick={() => openAuth('signin')}
              >
                Sign In
              </Button>
              <Button className="w-full" variant="outline" onClick={() => openAuth('signup')}>
                Sign Up
              </Button>
              <Button className="w-full" variant="ghost" onClick={playAsGuest}>
                Play as Guest
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Game */}
      <div className="flex flex-col items-center justify-center flex-1 p-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl mb-4 text-amber-900">🏴‍☠️ Treasure Hunt Game 🏴‍☠️</h1>
          <p className="text-amber-800 mb-4">Find the treasure chest to win the round!</p>
          <p className="text-amber-700 text-sm">💰 Treasure: +$150 | 💀 Skeleton: -$50</p>
        </div>

        <div className="mb-8 flex items-center gap-4">
          <div className="text-2xl text-center p-4 bg-amber-200/80 backdrop-blur-sm rounded-lg shadow-lg border-2 border-amber-400">
            <span className="text-amber-900">Score: </span>
            <span className={score >= 0 ? 'text-green-600' : 'text-red-600'}>${score}</span>
          </div>
          <div className="text-2xl text-center p-4 bg-white rounded-lg shadow-lg border-2 border-amber-400 min-w-[200px]">
            {gameEnded ? (
              <span className="text-amber-600 font-bold animate-bounce">🎉 Found!</span>
            ) : (
              <span className="text-amber-400">Keep digging…</span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {boxes.map((box) => (
            <motion.div
              key={box.id}
              className="flex flex-col items-center"
              style={{ cursor: box.isOpen || gameEnded ? 'default' : `url(${keyCursor}), pointer` }}
              whileHover={{ scale: box.isOpen || gameEnded ? 1 : 1.05 }}
              whileTap={{ scale: box.isOpen || gameEnded ? 1 : 0.95 }}
              onClick={() => openBox(box.id)}
            >
              <motion.div
                initial={{ rotateY: 0 }}
                animate={{ rotateY: box.isOpen ? 180 : 0, scale: box.isOpen ? 1.1 : 1 }}
                transition={{ duration: 0.6, ease: 'easeInOut' }}
                className="relative"
              >
                <img
                  src={box.isOpen ? (box.hasTreasure ? treasureChest : skeletonChest) : closedChest}
                  alt={box.isOpen ? (box.hasTreasure ? 'Treasure!' : 'Skeleton!') : 'Treasure Chest'}
                  className="w-48 h-48 object-contain drop-shadow-lg"
                />
                {box.isOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3, duration: 0.5 }}
                    className="absolute -top-8 left-1/2 transform -translate-x-1/2"
                  >
                    {box.hasTreasure ? (
                      <div className="text-2xl animate-bounce">✨💰✨</div>
                    ) : (
                      <div className="text-2xl animate-pulse">💀👻💀</div>
                    )}
                  </motion.div>
                )}
              </motion.div>
              <div className="mt-4 text-center">
                {box.isOpen ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4, duration: 0.3 }}
                    className={`text-lg p-2 rounded-lg ${
                      box.hasTreasure
                        ? 'bg-green-100 text-green-800 border border-green-300'
                        : 'bg-red-100 text-red-800 border border-red-300'
                    }`}
                  >
                    {box.hasTreasure ? '+$150' : '-$50'}
                  </motion.div>
                ) : (
                  <div className="text-amber-700 p-2">
                    {gameEnded ? '—' : 'Click to open!'}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        {gameEnded && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <div className="mb-4 p-6 bg-amber-200/80 backdrop-blur-sm rounded-xl shadow-lg border-2 border-amber-400">
              <h2 className="text-2xl mb-2 text-amber-900">Treasure Found! 🎉</h2>
              <p className="text-lg text-amber-800">
                Round Score:{' '}
                <span className={score >= 0 ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>${score}</span>
              </p>
              <p className="text-sm text-amber-600 mt-1">
                {score === 150
                  ? 'Perfect round — found it first try!'
                  : score >= 0
                  ? 'Nice find, treasure hunter! 🗺️'
                  : 'Costly hunt, but you found it! 💪'}
              </p>

              {/* Countdown */}
              <p className="text-sm text-amber-700 mt-3 font-medium">
                Next round in{' '}
                <span className="text-amber-900 font-bold text-lg">{countdown}</span>…
              </p>

              {user && scoreHistory.length > 0 && (
                <div className="mt-4 border-t border-amber-300 pt-4 text-left">
                  <p className="text-sm font-semibold text-amber-900 mb-2">Your Recent Scores:</p>
                  <ul className="space-y-1">
                    {scoreHistory.map((s, i) => (
                      <li key={i} className="flex justify-between text-sm">
                        <span className={s.score >= 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                          ${s.score}
                        </span>
                        <span className="text-amber-600 text-xs">
                          {new Date(s.played_at).toLocaleDateString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {!user && isGuest && (
                <p className="text-xs text-amber-600 mt-3">
                  <button className="underline cursor-pointer" onClick={() => openAuth('signup')}>
                    Create an account
                  </button>{' '}
                  to save your scores!
                </p>
              )}
            </div>
            <Button
              onClick={initializeGame}
              className="text-lg px-8 py-4 bg-amber-600 hover:bg-amber-700 text-white"
            >
              Play Now
            </Button>
          </motion.div>
        )}
      </div>

      <AuthModal
        open={authModalOpen}
        defaultTab={authModalTab}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
