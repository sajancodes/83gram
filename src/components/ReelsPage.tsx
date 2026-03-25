import React, { useState, useEffect, useRef } from 'react';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, increment, arrayUnion, arrayRemove, getDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Heart, MessageCircle, Send, MoreHorizontal, User } from 'lucide-react';

export const ReelsPage = () => {
  const [reels, setReels] = useState<any[]>([]);
  const [currentReelIndex, setCurrentReelIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'posts'),
      where('type', '==', 'reel')
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      docs.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setReels(docs);
    });
    return unsub;
  }, []);

  const handleScroll = () => {
    if (containerRef.current) {
      const { scrollTop, clientHeight } = containerRef.current;
      const index = Math.round(scrollTop / clientHeight);
      setCurrentReelIndex(index);
    }
  };

  return (
    <div 
      ref={containerRef}
      onScroll={handleScroll}
      className="flex flex-col items-center h-[calc(100vh-56px)] md:h-screen bg-black overflow-y-scroll snap-y snap-mandatory scrollbar-hide w-full"
    >
      {reels.length === 0 ? (
        <div className="text-white flex items-center justify-center h-full">No reels yet.</div>
      ) : (
        reels.map((reel, index) => (
          <Reel key={reel.id} reel={reel} isActive={index === currentReelIndex} />
        ))
      )}
    </div>
  );
};

const Reel = ({ reel, isActive }: { reel: any, isActive: boolean }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLiked, setIsLiked] = useState(false);

  useEffect(() => {
    if (auth.currentUser) {
      const checkLike = async () => {
        const likeDoc = await getDoc(doc(db, 'likes', `${auth.currentUser?.uid}_${reel.id}`));
        setIsLiked(likeDoc.exists());
      };
      checkLike();
    }
  }, [reel.id]);

  useEffect(() => {
    if (isActive && videoRef.current) {
      videoRef.current.play().catch(e => console.error("Auto-play failed:", e));
      setIsPlaying(true);
    } else if (videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }, [isActive]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const handleLike = async () => {
    if (!auth.currentUser) return;
    const likeRef = doc(db, 'likes', `${auth.currentUser.uid}_${reel.id}`);
    const postRef = doc(db, 'posts', reel.id);
    
    if (isLiked) {
      // Unlike
      setIsLiked(false);
      // In a real app, you'd delete the like doc and decrement count
    } else {
      // Like
      setIsLiked(true);
    }
  };

  return (
    <div className="w-full max-w-[400px] h-[calc(100vh-56px)] md:h-[calc(100vh-40px)] snap-start relative flex-shrink-0 bg-zinc-900 md:my-5 md:rounded-xl overflow-hidden flex items-center justify-center">
      <video
        ref={videoRef}
        src={reel.videoUrl}
        className="w-full h-full object-cover cursor-pointer"
        loop
        playsInline
        onClick={togglePlay}
      />
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-16 h-16 bg-black/50 rounded-full flex items-center justify-center">
            <div className="w-0 h-0 border-t-8 border-t-transparent border-l-[16px] border-l-white border-b-8 border-b-transparent ml-1" />
          </div>
        </div>
      )}
      <div className="absolute bottom-0 left-0 w-full p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex justify-between items-end">
        <div className="text-white flex-1 pr-4">
          <div className="flex items-center space-x-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-zinc-800 overflow-hidden flex items-center justify-center">
              {reel.authorProfilePic ? (
                <img src={reel.authorProfilePic} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User className="w-5 h-5 text-gray-400" />
              )}
            </div>
            <span className="font-bold text-sm">{reel.authorUsername}</span>
            <button className="border border-white text-white text-xs px-3 py-1 rounded-md font-semibold ml-2">Follow</button>
          </div>
          <p className="text-sm line-clamp-2">{reel.caption}</p>
        </div>
        <div className="flex flex-col items-center space-y-5 text-white pb-2">
          <div className="flex flex-col items-center group" onClick={handleLike}>
            <Heart className={`w-7 h-7 mb-1 cursor-pointer transition-transform group-hover:scale-110 ${isLiked ? 'fill-red-500 text-red-500' : 'hover:text-gray-300'}`} />
            <span className="text-xs font-semibold">{reel.likesCount || 0}</span>
          </div>
          <div className="flex flex-col items-center group">
            <MessageCircle className="w-7 h-7 mb-1 cursor-pointer transition-transform group-hover:scale-110 hover:text-gray-300" />
            <span className="text-xs font-semibold">{reel.commentsCount || 0}</span>
          </div>
          <div className="flex flex-col items-center group">
            <Send className="w-7 h-7 mb-1 cursor-pointer transition-transform group-hover:scale-110 hover:text-gray-300" />
          </div>
          <MoreHorizontal className="w-6 h-6 cursor-pointer hover:text-gray-300" />
        </div>
      </div>
    </div>
  );
};
