import React, { useState } from 'react';
import { Play, Plus, Check } from 'lucide-react';
import { Song } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface SearchResultItemProps {
  key?: string;
  song: Song;
  onPlay: (song: Song) => void;
  onAdd: (song: Song) => void;
}

export default function SearchResultItem({ song, onPlay, onAdd }: SearchResultItemProps) {
  const [isAdded, setIsAdded] = useState(false);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAdd(song);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  return (
    <div className="group flex items-center gap-4 p-4 rounded-xl bg-zinc-900/30 border border-zinc-800/50 hover:bg-zinc-900/60 hover:border-green-500/40 hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-all cursor-pointer">
      <div className="relative w-16 h-16 flex-shrink-0 rounded-lg bg-zinc-800 overflow-hidden border border-zinc-800 shadow-md">
        <img src={song.thumbnail} alt={song.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-300 backdrop-blur-[1px]">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onPlay(song);
            }}
            className="w-10 h-10 rounded-full bg-green-500 text-black flex items-center justify-center hover:scale-110 active:scale-90 transition-all shadow-[0_0_15px_rgba(34,197,94,0.4)]"
          >
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <h3 className="text-zinc-100 text-[15px] font-bold truncate group-hover:text-green-400 transition-colors leading-tight mb-1">
          {song.title}
        </h3>
        <p className="text-zinc-500 text-[11px] font-black uppercase tracking-[0.15em] opacity-80">{song.channelTitle}</p>
      </div>

      <div className="flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
        <motion.button
          whileTap={{ scale: 0.8 }}
          onClick={handleAdd}
          className={`p-2 rounded-full transition-all ${
            isAdded 
              ? 'bg-green-500 text-black shadow-[0_0_15px_rgba(34,197,94,0.4)]' 
              : 'bg-zinc-800/50 text-zinc-400 hover:text-green-500 hover:bg-green-500/10'
          }`}
          title={isAdded ? "Đã thêm" : "Thêm vào danh sách"}
        >
          <AnimatePresence mode="wait">
            {isAdded ? (
              <motion.div
                key="check"
                initial={{ scale: 0, rotate: -45 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0 }}
              >
                <Check className="w-5 h-5" />
              </motion.div>
            ) : (
              <motion.div
                key="plus"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
              >
                <Plus className="w-5 h-5" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
    </div>
  );
}
