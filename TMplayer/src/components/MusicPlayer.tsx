import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Repeat, Shuffle, Volume2, VolumeX, ListMusic, Gauge, Plus, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Song, RepeatMode } from '../types';

interface MusicPlayerProps {
  currentSong: Song | null;
  isPlaying: boolean;
  repeatMode: RepeatMode;
  isShuffle: boolean;
  onPlayPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleRepeat: () => void;
  onToggleShuffle: () => void;
  onTogglePlaylist: () => void;
  onAdd?: (song: Song) => void;
  onVolume: (volume: number) => void;
  volume: number;
  playerRef: React.MutableRefObject<any>;
  isMidnight?: boolean;
}

export default function MusicPlayer({
  currentSong,
  isPlaying,
  repeatMode,
  isShuffle,
  onPlayPause,
  onNext,
  onPrev,
  onToggleRepeat,
  onToggleShuffle,
  onTogglePlaylist,
  onAdd,
  onVolume,
  volume,
  playerRef,
  isMidnight
}: MusicPlayerProps) {
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const progressInterval = useRef<any>(null);

  const playbackRates = [0.5, 0.75, 1, 1.25, 1.5, 2];

  useEffect(() => {
    if (isPlaying && playerRef.current?.getCurrentTime) {
      progressInterval.current = setInterval(() => {
        const current = playerRef.current.getCurrentTime();
        const dur = playerRef.current.getDuration();
        if (typeof current === 'number' && !isNaN(current)) {
          setCurrentTime(current);
        }
        if (typeof dur === 'number' && !isNaN(dur)) {
          setDuration(dur);
        }
      }, 500);
    } else {
      clearInterval(progressInterval.current);
    }
    return () => clearInterval(progressInterval.current);
  }, [isPlaying, playerRef]);

  useEffect(() => {
    if (playerRef.current) {
      if (typeof playerRef.current.setVolume === 'function') {
        playerRef.current.setVolume(volume);
      }
      if (typeof playerRef.current.setPlaybackRate === 'function') {
        playerRef.current.setPlaybackRate(playbackRate);
      }
      if (typeof playerRef.current.mute === 'function') {
        if (isMuted) playerRef.current.mute();
        else playerRef.current.unMute();
      }
    }
  }, [playerRef.current, volume, playbackRate, isMuted]);

  const toggleMute = () => {
    if (playerRef.current) {
      if (isMuted) {
        playerRef.current.unMute();
        setIsMuted(false);
      } else {
        playerRef.current.mute();
        setIsMuted(true);
      }
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    onVolume(val);
    if (val > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate);
    if (playerRef.current && playerRef.current.setPlaybackRate) {
      playerRef.current.setPlaybackRate(rate);
    }
    setShowSpeedMenu(false);
  };

  const handleAdd = () => {
    if (onAdd) {
      onAdd(currentSong);
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 2000);
    }
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (!isNaN(time)) {
      playerRef.current?.seekTo(time, true);
      setCurrentTime(time);
    }
  };

  // Utility to clean titles
  const cleanTitle = (title: string) => {
    return title
      .replace(/\(lyrics\)/gi, '')
      .replace(/\[lyrics\]/gi, '')
      .replace(/\(official video\)/gi, '')
      .replace(/\[official video\]/gi, '')
      .replace(/\(official music video\)/gi, '')
      .replace(/【.*?】/g, '')
      .replace(/\(.*?\)/g, (match) => {
        const lower = match.toLowerCase();
        if (lower.includes('lyrics') || lower.includes('video') || lower.includes('audio')) return '';
        return match;
      })
      .replace(/\s+/g, ' ')
      .trim();
  };

  if (!currentSong) return null;

  return (
    <motion.div
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      className={`h-14 ${isMidnight ? 'bg-black border-zinc-900' : 'bg-[#0a0a0a] border-zinc-800'} border-t px-6 py-1 z-50 flex-shrink-0 transition-colors duration-500`}
    >
      <div className="h-full flex items-center justify-between gap-6">
        {/* Left Side: Song Info */}
        <div className="flex items-center gap-3 w-[260px] overflow-hidden group/info">
          <div className="w-9 h-9 rounded bg-zinc-900 overflow-hidden border border-zinc-800 flex-shrink-0">
            <img src={currentSong.thumbnail} alt="" className="w-full h-full object-cover" />
          </div>
          <div className="overflow-hidden flex-1">
            <div className="flex items-center gap-3 mb-0.5">
              <h3 className="text-zinc-100 font-bold truncate text-[12.5px] leading-tight">
                {cleanTitle(currentSong.title)}
              </h3>
              {onAdd && (
                <motion.button 
                  whileTap={{ scale: 0.85 }}
                  onClick={handleAdd}
                  className={`flex-shrink-0 p-2.5 rounded-full transition-all shadow-xl ml-4 ${
                    isAdded 
                      ? 'bg-green-500 text-black shadow-[0_0_20px_rgba(34,197,94,0.5)] opacity-100 scale-110' 
                      : 'bg-zinc-800/90 text-zinc-400 hover:text-green-500 hover:bg-green-500/20 opacity-0 group-hover/info:opacity-100 hover:scale-110'
                  }`}
                  title={isAdded ? "Đã thêm" : "Thêm vào thư viện"}
                >
                  <AnimatePresence mode="wait">
                    {isAdded ? (
                      <motion.div
                        key="check"
                        initial={{ scale: 0, rotate: -45 }}
                        animate={{ scale: 1, rotate: 0 }}
                        exit={{ scale: 0 }}
                      >
                        <Check className="w-4 h-4" />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="plus"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                      >
                        <Plus className="w-4 h-4" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.button>
              )}
            </div>
            <p className="text-zinc-500 text-[10px] truncate uppercase tracking-wider font-semibold opacity-70">
              {currentSong.channelTitle}
            </p>
          </div>
        </div>

        {/* Center: Controls & Progress */}
        <div className="flex-1 max-w-xl flex flex-col items-center">
          {/* Controls */}
          <div className="flex items-center gap-6 mb-1">
            <button
              onClick={onToggleShuffle}
              className={`transition-colors ${isShuffle ? 'text-green-500' : 'text-zinc-600 hover:text-zinc-400'}`}
              title="Phát ngẫu nhiên"
            >
              <Shuffle className="w-3 h-3" />
            </button>
            <button onClick={onPrev} className="text-zinc-400 hover:text-green-500 transition-colors">
              <SkipBack className="w-4 h-4 fill-current" />
            </button>
            <button
              onClick={onPlayPause}
              className="w-8 h-8 rounded-full bg-green-500 text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-[0_0_10px_rgba(34,197,94,0.3)]"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>
            <button onClick={onNext} className="text-zinc-400 hover:text-green-500 transition-colors">
              <SkipForward className="w-4 h-4 fill-current" />
            </button>
            <button
              onClick={onToggleRepeat}
              className={`transition-colors relative ${repeatMode !== 'none' ? 'text-green-500' : 'text-zinc-600 hover:text-zinc-400'}`}
              title="Lặp lại"
            >
              <Repeat className="w-3 h-3" />
              {repeatMode === 'one' && <span className="absolute -top-1 -right-1 text-[7px] font-bold">1</span>}
            </button>
          </div>

          {/* Progress Section */}
          <div className="w-full flex items-center gap-4 px-4 relative group/progress">
            <span className="text-[10px] font-mono text-zinc-500 w-9 text-right tabular-nums opacity-60 group-hover/progress:opacity-100 transition-opacity">
              {formatTime(currentTime)}
            </span>
            <div className="flex-1 relative h-1.5 bg-zinc-900 rounded-full cursor-pointer overflow-hidden group/bar">
              {/* Progress Background */}
              <div 
                className="absolute inset-y-0 left-0 bg-green-500/20 group-hover/progress:bg-green-500/30 transition-colors"
                style={{ width: '100%' }}
              />
              
              {/* Active Progress */}
              <motion.div 
                className="absolute inset-y-0 left-0 bg-green-500 rounded-full shadow-[0_0_10px_rgba(34,197,94,0.3)] z-10" 
                style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                layoutId="progress-bar"
              />

              {/* Seek Input (Hidden but Functional) */}
              <input
                type="range"
                min="0"
                max={duration || 100}
                value={currentTime || 0}
                onChange={handleSeek}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-30"
              />
            </div>
            
            <span className="text-[10px] font-mono text-zinc-500 w-9 tabular-nums opacity-60 group-hover/progress:opacity-100 transition-opacity">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Right Side: Volume & Speed & Playlist Toggle */}
        <div className="w-[260px] hidden md:flex items-center justify-end gap-4">
          {/* Speed Selector */}
          <div className="relative">
            <button 
              onClick={() => setShowSpeedMenu(!showSpeedMenu)}
              className="flex items-center gap-1.5 px-2 py-1 rounded hover:bg-zinc-900 transition-colors"
              title="Tốc độ phát"
            >
              <Gauge className="w-3.5 h-3.5 text-zinc-500" />
              <span className="text-[10px] font-black text-zinc-400 w-6">{playbackRate}x</span>
            </button>

            <AnimatePresence>
              {showSpeedMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowSpeedMenu(false)} 
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute bottom-full right-0 mb-2 bg-zinc-950 border border-zinc-800 rounded-lg p-1 min-w-[80px] z-50 shadow-2xl"
                  >
                    <div className="px-3 py-1.5 text-[9px] font-black text-zinc-600 uppercase tracking-tighter border-b border-zinc-900 mb-1">Tốc độ</div>
                    {playbackRates.map((rate) => (
                      <button
                        key={rate}
                        onClick={() => handleRateChange(rate)}
                        className={`w-full text-left px-3 py-1.5 rounded text-[10px] font-bold transition-colors ${
                          playbackRate === rate 
                            ? 'text-green-500 bg-green-500/10' 
                            : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-2 group/volume">
            <button 
              onClick={toggleMute}
              className="text-zinc-500 hover:text-zinc-300 transition-colors"
              title={isMuted ? "Bật âm" : "Tắt âm"}
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <div className="w-20 h-1 bg-zinc-900 rounded-full relative overflow-hidden">
              <div 
                className="absolute inset-y-0 left-0 bg-zinc-600 group-hover/volume:bg-green-500 transition-colors" 
                style={{ width: `${volume}%` }}
              />
              <input
                type="range"
                min="0"
                max="100"
                value={volume}
                onChange={handleVolumeChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
          </div>

          <button 
            onClick={onTogglePlaylist} 
            className="text-zinc-500 hover:text-green-500 transition-colors ml-2"
            title="Mở thư viện"
          >
            <ListMusic className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>

  );
}
