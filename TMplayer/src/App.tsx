import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import axios from 'axios';
import { Song, RepeatMode } from './types';
import SearchBar from './components/SearchBar';
import SearchResultItem from './components/SearchResultItem';
import MusicPlayer from './components/MusicPlayer';
import Playlist from './components/Playlist';
import MusicVisualizer from './components/MusicVisualizer';
import { Music, LayoutGrid, Heart, Moon, Sun, ListMusic } from 'lucide-react';

declare global {
  interface Window {
    onYouTubeIframeAPIReady: () => void;
    YT: any;
  }
}

export default function App() {
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [isMidnight, setIsMidnight] = useState(() => {
    return localStorage.getItem('tm_midnight') === 'true';
  });
  const [playlist, setPlaylist] = useState<Song[]>(() => {
    const saved = localStorage.getItem('tm_playlist');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [isShuffle, setIsShuffle] = useState(false);
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [volume, setVolume] = useState(100);

  const playerRef = useRef<any>(null);
  const fadeInterval = useRef<any>(null);

  // Load YouTube API
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

      window.onYouTubeIframeAPIReady = () => {
        initPlayer();
      };
    } else {
      initPlayer();
    }

    return () => {
      clearInterval(fadeInterval.current);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('tm_playlist', JSON.stringify(playlist));
  }, [playlist]);

  useEffect(() => {
    localStorage.setItem('tm_midnight', isMidnight.toString());
  }, [isMidnight]);

  const initPlayer = () => {
    playerRef.current = new window.YT.Player('youtube-player', {
      height: '0',
      width: '0',
      playerVars: {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        rel: 0,
        showinfo: 0,
        iv_load_policy: 3,
        cc_load_policy: 0,
        modestbranding: 1,
      },
      events: {
        onStateChange: (event: any) => {
          if (event.data === window.YT.PlayerState.ENDED) {
            handleSongEnd();
          }
        },
      },
    });
  };

  const handleSongEnd = useCallback(() => {
    if (repeatMode === 'one') {
      playerRef.current?.seekTo(0);
      playerRef.current?.playVideo();
    } else {
      playNext();
    }
  }, [repeatMode, playlist, currentSong]);

  const playNext = useCallback(() => {
    if (playlist.length === 0) return;
    
    let nextIndex = 0;
    const currentIndex = playlist.findIndex(s => s.id === currentSong?.id);

    if (isShuffle) {
      nextIndex = Math.floor(Math.random() * playlist.length);
    } else {
      nextIndex = (currentIndex + 1) % playlist.length;
      if (nextIndex === 0 && repeatMode === 'none') {
        setIsPlaying(false);
        return;
      }
    }
    
    playSong(playlist[nextIndex]);
  }, [playlist, currentSong, isShuffle, repeatMode]);

  const playPrev = useCallback(() => {
    if (playlist.length === 0) return;
    
    const currentIndex = playlist.findIndex(s => s.id === currentSong?.id);
    let prevIndex = (currentIndex - 1 + playlist.length) % playlist.length;
    
    playSong(playlist[prevIndex]);
  }, [playlist, currentSong]);

  const fadeAudio = (direction: 'in' | 'out', onComplete?: () => void) => {
    clearInterval(fadeInterval.current);
    let volume = direction === 'in' ? 0 : 100;
    playerRef.current?.setVolume(volume);
    
    fadeInterval.current = setInterval(() => {
      if (direction === 'in') {
        volume += 10;
        if (volume >= 100) {
          playerRef.current?.setVolume(100);
          clearInterval(fadeInterval.current);
          onComplete?.();
        } else {
          playerRef.current?.setVolume(volume);
        }
      } else {
        volume -= 10;
        if (volume <= 0) {
          playerRef.current?.setVolume(0);
          clearInterval(fadeInterval.current);
          onComplete?.();
        } else {
          playerRef.current?.setVolume(volume);
        }
      }
    }, 50);
  };

  const playSong = (song: Song) => {
    if (currentSong?.id === song.id && playerRef.current) {
      if (isPlaying) {
        playerRef.current.pauseVideo();
        setIsPlaying(false);
      } else {
        playerRef.current.playVideo();
        setIsPlaying(true);
      }
      return;
    }

    setCurrentSong(song);
    setIsPlaying(true);

    if (playerRef.current) {
      playerRef.current.loadVideoById(song.id);
      fadeAudio('in');
      
      // We no longer automatically add to playlist here 
      // as per user request to only add via the "+" button
    }
  };

  const handleSearch = async (query: string) => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/search?q=${encodeURIComponent(query)}`);
      setSearchResults(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const addToPlaylist = (song: Song) => {
    if (!playlist.find(s => s.id === song.id)) {
      setPlaylist(prev => [...prev, song]);
    }
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault(); // Prevent scrolling
        if (currentSong) {
          if (isPlaying) {
            playerRef.current?.pauseVideo();
            setIsPlaying(false);
          } else {
            playerRef.current?.playVideo();
            setIsPlaying(true);
          }
        }
      } else if (e.code === 'ArrowRight') {
        if (currentSong) playNext();
      } else if (e.code === 'ArrowLeft') {
        if (currentSong) playPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentSong, isPlaying, playNext, playPrev]);

  return (
    <div className={`min-h-screen ${isMidnight ? 'bg-black' : 'bg-[#050505]'} text-zinc-100 flex flex-col font-sans selection:bg-green-500/30 selection:text-green-500 transition-colors duration-500`}>
      {/* Hidden YouTube Player */}
      <div id="youtube-player" className="hidden"></div>

      {/* Main Container */}
      <div className="flex-1 flex flex-col w-full max-w-[1400px] mx-auto h-screen overflow-hidden">
        <div className={`flex-1 ${isMidnight ? 'bg-black border-zinc-900' : 'bg-[#0a0a0a] border-zinc-800'} border flex flex-col shadow-2xl shadow-green-500/5 transition-all duration-500`}>
          
          {/* Header */}
          <header className={`h-14 border-b ${isMidnight ? 'border-zinc-900' : 'border-zinc-800'} flex items-center px-6 justify-between flex-shrink-0 transition-colors`}>
            <div className="flex items-center gap-2">
               <div className="font-black tracking-tighter text-lg uppercase italic">
                 THE<span className="text-green-500">MASTER</span>
               </div>
            </div>
            
            <div className="flex-1 max-w-xl mx-8">
              <SearchBar onSearch={handleSearch} />
            </div>

            <div className="flex items-center gap-4">
              <button 
                onClick={() => setIsPlaylistOpen(!isPlaylistOpen)}
                className={`p-2 rounded-full transition-colors ${isPlaylistOpen ? 'text-green-500 bg-green-500/10' : 'text-zinc-500 hover:text-zinc-300 bg-zinc-900'}`}
                title="Mở thư viện"
              >
                <ListMusic className="w-4 h-4" />
              </button>
              
              <button 
                onClick={() => setIsMidnight(!isMidnight)}
                className={`p-2 rounded-full transition-colors ${isMidnight ? 'text-green-500 bg-green-500/10' : 'text-zinc-500 hover:text-zinc-300 bg-zinc-900'}`}
                title={isMidnight ? "Chuyển sang Giao diện Tối" : "Chuyển sang Giao diện OLED"}
              >
                {isMidnight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </header>

          {/* Content Grid */}
          <div className="flex-1 flex overflow-hidden">
            {/* Main Area: Player or Search Results */}
            <main className="flex-1 flex flex-col overflow-y-auto custom-scrollbar bg-[#050505]/30">
              <div className="p-6 md:p-8">
                <AnimatePresence mode="wait">
                  {searchResults.length > 0 ? (
                    <motion.div
                      key="results"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                    >
                      {searchResults.map((song: Song) => (
                        <SearchResultItem 
                          key={song.id} 
                          song={song} 
                          onPlay={playSong} 
                          onAdd={addToPlaylist} 
                        />
                      ))}
                    </motion.div>
                  ) : currentSong ? (
                    <motion.div
                      key="player-view"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex flex-col items-center justify-center py-12 text-center max-w-2xl mx-auto group"
                    >
                      <div className="relative">
                        {/* Dynamic Glow Backlight & Blur Layer (Linked to Volume) */}
                        <AnimatePresence>
                          {isPlaying && (
                            <>
                              <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ 
                                  opacity: [0.2, 0.4, 0.2],
                                  scale: [1, 1.2, 1],
                                  backgroundColor: ["rgba(34,197,94,0.3)", "rgba(59,130,246,0.3)", "rgba(168,85,247,0.3)", "rgba(34,197,94,0.3)"]
                                }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                                className="absolute -inset-12 blur-[60px] rounded-full z-0 pointer-events-none"
                              />
                              <div 
                                className="absolute inset-0 bg-zinc-950/20 rounded-lg z-0 pointer-events-none transition-all duration-300" 
                                style={{ 
                                  backdropFilter: `blur(${Math.max(5, volume / 10)}px)`,
                                  WebkitBackdropFilter: `blur(${Math.max(5, volume / 10)}px)`
                                }}
                              />
                            </>
                          )}
                        </AnimatePresence>

                        <motion.div 
                          key={currentSong.id} // Trigger flip on song change
                          initial={{ rotateY: 180, opacity: 0 }}
                          animate={{ 
                            rotateY: 0, 
                            opacity: 1,
                            borderRadius: isPlaying ? "40px" : "12px",
                            boxShadow: isPlaying 
                              ? `0 0 ${25 + (volume / 2)}px rgba(${34 + volume/2}, ${197 - volume/4}, ${94 + volume}, ${(volume / 200) + 0.15})`
                              : "0 0 20px rgba(0,0,0,0.5)"
                          }}
                          transition={isPlaying ? {
                            borderRadius: { duration: 0.5 },
                            boxShadow: { duration: 0.2, ease: "linear" } 
                          } : {}}
                          whileHover={{ scale: 1.05 }}
                          className="relative w-64 h-64 md:w-80 md:h-80 bg-zinc-900 border border-zinc-800/50 mb-10 flex items-center justify-center overflow-hidden z-10 transition-shadow duration-300 group/thumb"
                          onMouseMove={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const x = e.clientX - rect.left;
                            const y = e.clientY - rect.top;
                            
                            // Parallax offsets
                            const px = (x / rect.width - 0.5) * 20;
                            const py = (y / rect.height - 0.5) * 20;
                            
                            e.currentTarget.style.setProperty('--mouse-x', `${x}px`);
                            e.currentTarget.style.setProperty('--mouse-y', `${y}px`);
                            e.currentTarget.style.setProperty('--px', `${px}px`);
                            e.currentTarget.style.setProperty('--py', `${py}px`);
                          }}
                        >
                          {/* Rotating Border Highlight */}
                          <AnimatePresence>
                            {isPlaying && (
                              <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="absolute inset-0 z-0 pointer-events-none"
                              >
                                <motion.div
                                  animate={{ rotate: 360 }}
                                  transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                                  className="absolute inset-[-100%] bg-[conic-gradient(from_0deg,transparent_0%,rgba(34,197,94,0.3)_50%,transparent_100%)]"
                                  style={{ transform: 'translate(calc(var(--px) * -0.5), calc(var(--py) * -0.5))' }}
                                />
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <motion.div
                            animate={isPlaying ? {
                              scale: [1, 1.02, 1],
                              x: [0, -1, 1, -1, 1, 0] // Subtle vibration
                            } : { scale: 1 }}
                            transition={{ 
                              scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
                              x: { duration: 0.5, ease: "easeInOut" }
                            }}
                            className="w-full h-full relative z-10"
                            style={{ transform: 'translate(var(--px), var(--py))' }}
                          >
                            {/* Base Layer: Blurred Thumbnail */}
                            <img 
                              src={currentSong.thumbnail} 
                              alt="" 
                              className="w-full h-full object-cover opacity-40 blur-md transition-opacity"
                            />
                            
                            {/* Top Layer: Sharp Thumbnail revealed by clip-path (The "Lens") */}
                            <div 
                              className="absolute inset-0 z-20 pointer-events-none transition-opacity duration-300 opacity-0 group-hover/thumb:opacity-100"
                              style={{
                                backgroundImage: `url(${currentSong.thumbnail})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                clipPath: 'circle(100px at var(--mouse-x) var(--mouse-y))',
                                WebkitClipPath: 'circle(100px at var(--mouse-x) var(--mouse-y))',
                              }}
                            />

                            {/* Frosted Glass Overlay for extra depth */}
                            <div className="absolute inset-0 bg-white/5 backdrop-blur-[2px] pointer-events-none z-10" />

                            {/* Moving Gradient Overlay */}
                            <motion.div 
                              animate={{ 
                                background: [
                                  "linear-gradient(45deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0) 100%)",
                                  "linear-gradient(225deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0) 100%)",
                                ],
                                x: ["-100%", "100%"]
                              }}
                              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                              className="absolute inset-0 pointer-events-none"
                            />
                          </motion.div>

                          {/* Simulated Visualizer Overlay */}
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                            <MusicVisualizer isPlaying={isPlaying} />
                          </div>
                        </motion.div>
                      </div>
                      <div className="text-[10px] font-bold text-green-500 tracking-[0.2em] mb-2 uppercase">ĐANG PHÁT</div>
                      <h2 className="text-3xl md:text-4xl font-semibold mb-2 tracking-tight">
                        {currentSong.title.replace(/\(lyrics\)/gi, '').replace(/\[lyrics\]/gi, '').trim()}
                      </h2>
                      <p className="text-zinc-500 text-lg mb-8">{currentSong.channelTitle}</p>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="h-[60vh] flex flex-col items-center justify-center text-center space-y-6"
                    >
                      <div className="w-20 h-20 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                        <Music className="w-8 h-8 text-zinc-700" />
                      </div>
                      <div className="space-y-1">
                        <h2 className="text-xl font-bold text-zinc-200">Bắt đầu khám phá</h2>
                        <p className="text-zinc-500 text-sm">Tìm kiếm bài hát yêu thích của bạn ngay.</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </main>

            <Playlist
                isOpen={isPlaylistOpen}
                onClose={() => setIsPlaylistOpen(false)}
                songs={playlist}
                currentSong={currentSong}
                onReorder={setPlaylist}
                onSelect={playSong}
                onRemove={(id) => setPlaylist(prev => prev.filter(s => s.id !== id))}
              />
          </div>

          {/* Bottom Bar Controls */}
          <MusicPlayer
            currentSong={currentSong}
            isPlaying={isPlaying}
            repeatMode={repeatMode}
            isShuffle={isShuffle}
            playerRef={playerRef}
            isMidnight={isMidnight}
            volume={volume}
            onVolume={(v) => {
              playerRef.current?.setVolume(v);
              setVolume(v);
            }}
            onPlayPause={() => {
              if (isPlaying) {
                playerRef.current?.pauseVideo();
                setIsPlaying(false);
              } else {
                playerRef.current?.playVideo();
                setIsPlaying(true);
              }
            }}
            onNext={playNext}
            onPrev={playPrev}
            onToggleRepeat={() => {
              const modes: RepeatMode[] = ['none', 'all', 'one'];
              setRepeatMode(prev => modes[(modes.indexOf(prev) + 1) % modes.length]);
            }}
            onToggleShuffle={() => setIsShuffle(!isShuffle)}
            onTogglePlaylist={() => setIsPlaylistOpen(!isPlaylistOpen)}
            onAdd={addToPlaylist}
          />
        </div>
      </div>

      {/* Mobile Playlist Overlay (Optional if you want it strictly separate) */}
      {!isPlaylistOpen && null} 
    </div>
  );
}
