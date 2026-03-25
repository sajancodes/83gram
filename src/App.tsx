import { BrowserRouter as Router, Routes, Route, Link, useLocation, useParams, useNavigate } from 'react-router-dom';
import React, { useState, useEffect, Component } from 'react';
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, getDoc, setDoc, updateDoc, where, getDocs, arrayUnion, arrayRemove, limit, getDocFromServer, deleteDoc, increment } from 'firebase/firestore';
import { Home, Search, Compass, Film, MessageCircle, Heart, PlusSquare, User, Menu, MoreHorizontal, Bookmark, Send, Settings, Edit3, Trash2, ChevronLeft, ChevronRight, X, Layers, Image } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { ReelsPage } from './components/ReelsPage';

const createNotification = async (recipientId: string, type: 'like' | 'comment' | 'follow', extraData: any = {}) => {
  if (!auth.currentUser || recipientId === auth.currentUser.uid) return;
  
  const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
  const userData = userDoc.data();
  
  await addDoc(collection(db, 'notifications'), {
    recipientId,
    senderId: auth.currentUser.uid,
    senderUsername: userData?.username || auth.currentUser.email?.split('@')[0],
    senderProfilePic: userData?.profilePicUrl || '',
    type,
    read: false,
    createdAt: serverTimestamp(),
    ...extraData
  });
};

const AuthPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = `${username.toLowerCase()}@83gram.local`;
    try {
      if (isRegister) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, 'users', userCredential.user.uid), {
          uid: userCredential.user.uid,
          username: username.toLowerCase(),
          fullName: username,
          bio: '',
          profilePicUrl: '',
          followers: [],
          following: [],
          role: username.toLowerCase() === 'sajanoffrai' ? 'admin' : 'user',
          createdAt: serverTimestamp()
        });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error: any) {
      console.error(error);
      alert('Auth failed: ' + error.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black py-10">
      <div className="flex flex-col items-center w-full max-w-[350px]">
        <div className="bg-black border border-gray-800 p-10 w-full flex flex-col items-center mb-3">
          <h1 className="insta-logo mb-8">83gram</h1>
          <form onSubmit={handleAuth} className="w-full space-y-2">
            <input type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full bg-zinc-900 border border-gray-800 rounded-sm px-2 py-2 text-xs focus:outline-none focus:border-gray-700 text-white" />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-zinc-900 border border-gray-800 rounded-sm px-2 py-2 text-xs focus:outline-none focus:border-gray-700 text-white" />
            <button type="submit" className="w-full bg-[#0095f6] text-white rounded-lg py-1.5 font-semibold text-sm mt-2 hover:bg-[#1877f2] transition-colors">{isRegister ? 'Sign up' : 'Log in'}</button>
          </form>
          <div className="flex items-center w-full my-4">
            <div className="flex-1 h-px bg-gray-800"></div>
            <span className="px-4 text-gray-400 text-sm font-semibold">OR</span>
            <div className="flex-1 h-px bg-gray-800"></div>
          </div>
          <button className="text-[#385185] text-sm font-semibold flex items-center justify-center">
            Log in with Facebook
          </button>
        </div>
        <div className="bg-black border border-gray-800 p-5 w-full flex justify-center items-center">
          <p className="text-sm text-gray-400">
            {isRegister ? 'Have an account? ' : "Don't have an account? "}
            <button onClick={() => setIsRegister(!isRegister)} className="text-[#0095f6] font-semibold">{isRegister ? 'Log in' : 'Sign up'}</button>
          </p>
        </div>
      </div>
    </div>
  );
};

const NavItem = ({ to, icon, label, active, onClick }: any) => {
  const content = (
    <div className={`flex items-center p-3 hover:bg-zinc-900 rounded-lg group transition-colors ${active ? 'font-bold' : ''}`}>
      <div className={`w-6 h-6 group-hover:scale-105 transition-transform ${active ? 'stroke-[3px]' : ''}`}>{icon}</div>
      <span className="ml-4 hidden lg:block text-base">{label}</span>
    </div>
  );

  if (onClick) {
    return <button onClick={onClick} className="w-full text-left">{content}</button>;
  }

  return <Link to={to} className="block">{content}</Link>;
};

const Layout = ({ children, user }: any) => {
  const location = useLocation();
  const [username, setUsername] = useState(user.email?.split('@')[0]);
  const [showMore, setShowMore] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setUsername(data.username);
        
        // Auto-promote sajanoffrai to admin if not already
        if (data.username === 'sajanoffrai' && data.role !== 'admin') {
          updateDoc(doc(db, 'users', user.uid), { role: 'admin' });
        }
      }
    });
    return unsub;
  }, [user.uid]);

  return (
    <div className="min-h-screen bg-black flex flex-col md:flex-row text-white">
      {/* Desktop Sidebar */}
      <nav className="hidden md:flex w-[72px] lg:w-[244px] border-r border-gray-800 p-3 lg:p-5 flex-col fixed h-full bg-black z-50">
        <Link to="/" className="mb-8 mt-2 px-2 lg:px-0">
          <h1 className="insta-logo hidden lg:block">83gram</h1>
          <div className="lg:hidden flex justify-center"><Home className="w-6 h-6" /></div>
        </Link>
        <div className="space-y-2 flex-1">
          <NavItem to="/" icon={<Home />} label="Home" active={location.pathname === '/'} />
          <NavItem to="/explore" icon={<Search />} label="Search" active={location.pathname === '/explore'} />
          <NavItem to="/explore" icon={<Compass />} label="Explore" active={location.pathname === '/explore'} />
          <NavItem to="/reels" icon={<Film />} label="Reels" active={location.pathname === '/reels'} />
          <NavItem to="/direct/inbox" icon={<MessageCircle />} label="Messages" active={location.pathname.startsWith('/direct')} />
          <NavItem to="/notifications" icon={<Heart />} label="Notifications" active={location.pathname === '/notifications'} />
          <NavItem to="/upload" icon={<PlusSquare />} label="Create" active={location.pathname === '/upload'} />
          <NavItem to={`/profile/${username}`} icon={<User />} label="Profile" active={location.pathname.includes('/profile')} />
        </div>
        <div className="mt-auto relative">
          {showMore && (
            <div className="absolute bottom-16 left-0 w-full bg-black border border-gray-800 rounded-xl shadow-xl z-50 overflow-hidden py-2">
              <Link to="/settings" onClick={() => setShowMore(false)} className="w-full flex items-center p-4 hover:bg-zinc-900 text-sm">
                <Settings className="w-5 h-5 mr-3" />
                Settings
              </Link>
              <button onClick={() => { setShowMore(false); alert('Activity coming soon!'); }} className="w-full flex items-center p-4 hover:bg-zinc-900 text-sm">
                <Heart className="w-5 h-5 mr-3" />
                Your activity
              </button>
              <div className="h-px bg-gray-800 my-1"></div>
              <button onClick={() => signOut(auth)} className="w-full flex items-center p-4 hover:bg-zinc-900 text-sm">
                Log out
              </button>
            </div>
          )}
          <button onClick={() => setShowMore(!showMore)} className="flex items-center p-3 hover:bg-zinc-900 rounded-lg group transition-colors w-full">
            <Menu className="w-6 h-6 group-hover:scale-105 transition-transform" />
            <span className="ml-4 hidden lg:block text-base">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile Top Nav */}
      <nav className="md:hidden fixed top-0 w-full bg-black border-b border-gray-800 h-14 flex items-center justify-between px-4 z-50">
        <h1 className="insta-logo text-2xl">83gram</h1>
        <div className="flex space-x-4">
          <Link to="/notifications"><Heart className="w-6 h-6 cursor-pointer" /></Link>
          <Link to="/direct/inbox"><MessageCircle className="w-6 h-6" /></Link>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 md:ml-[72px] lg:ml-[244px] pt-14 md:pt-0 pb-12 md:pb-0 flex justify-center bg-black">
        <div className="w-full max-w-[935px]">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 w-full bg-black border-t border-gray-800 h-12 flex items-center justify-around z-50">
        <Link to="/"><Home className="w-6 h-6" /></Link>
        <Link to="/explore"><Search className="w-6 h-6" /></Link>
        <Link to="/upload"><PlusSquare className="w-6 h-6" /></Link>
        <Link to="/reels" className="cursor-pointer"><Film className="w-6 h-6" /></Link>
        <Link to={`/profile/${username}`}><User className="w-6 h-6" /></Link>
      </nav>
    </div>
  );
};

const PostCard = ({ post }: any) => {
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState<any[]>([]);
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [currentUserDoc, setCurrentUserDoc] = useState<any>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const commentInputRef = React.useRef<HTMLInputElement>(null);

  const [authorDoc, setAuthorDoc] = useState<any>(null);

  useEffect(() => {
    if (!post.authorUid) return;
    const unsub = onSnapshot(doc(db, 'users', post.authorUid), (docSnap) => {
      if (docSnap.exists()) {
        setAuthorDoc(docSnap.data());
      }
    });
    return unsub;
  }, [post.authorUid]);

  const imageUrls = post.imageUrls || (post.imageUrl ? [post.imageUrl] : []);

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsub = onSnapshot(doc(db, 'users', auth.currentUser.uid), (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setCurrentUserDoc(data);
        setIsSaved(data.savedPosts?.includes(post.id));
      }
    });
    return unsub;
  }, [post.id]);

  useEffect(() => {
    setIsLiked(post.likedBy?.includes(auth.currentUser?.uid));
  }, [post.likedBy]);

  useEffect(() => {
    const q = query(collection(db, `posts/${post.id}/comments`), orderBy('createdAt', 'desc'), limit(2));
    const unsub = onSnapshot(q, (snap) => {
      setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `posts/${post.id}/comments`);
    });
    return unsub;
  }, [post.id]);

  const handleLike = async () => {
    if (!auth.currentUser) return;
    const postRef = doc(db, 'posts', post.id);
    if (isLiked) {
      await updateDoc(postRef, {
        likedBy: arrayRemove(auth.currentUser.uid),
        likesCount: (post.likesCount || 1) - 1
      });
    } else {
      await updateDoc(postRef, {
        likedBy: arrayUnion(auth.currentUser.uid),
        likesCount: (post.likesCount || 0) + 1
      });
      // Trigger notification
      createNotification(post.authorUid, 'like', {
        postId: post.id,
        postImage: post.imageUrl || (post.imageUrls?.[0] || ''),
        text: 'liked your post'
      });
    }
  };

  const handleSave = async () => {
    if (!auth.currentUser) return;
    const userRef = doc(db, 'users', auth.currentUser.uid);
    if (isSaved) {
      await updateDoc(userRef, { savedPosts: arrayRemove(post.id) });
    } else {
      await updateDoc(userRef, { savedPosts: arrayUnion(post.id) });
    }
  };

  const handleShare = () => {
    const url = `${window.location.origin}/profile/${post.authorUsername}`;
    navigator.clipboard.writeText(url);
    alert('Link copied to clipboard!');
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this post?')) {
      try {
        await deleteDoc(doc(db, 'posts', post.id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `posts/${post.id}`);
      }
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteDoc(doc(db, `posts/${post.id}/comments`, commentId));
      await updateDoc(doc(db, 'posts', post.id), {
        commentsCount: (post.commentsCount || 1) - 1
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${post.id}/comments/${commentId}`);
    }
  };

  const isAdmin = currentUserDoc?.role === 'admin' || auth.currentUser?.email === 'ab4290025@gmail.com';
  const canDelete = isAdmin || post.authorUid === auth.currentUser?.uid;

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || !auth.currentUser) return;
    const commentData = {
      text: comment,
      authorUsername: currentUserDoc?.username || auth.currentUser.email?.split('@')[0],
      authorId: auth.currentUser.uid,
      createdAt: serverTimestamp()
    };
    await addDoc(collection(db, `posts/${post.id}/comments`), commentData);
    await updateDoc(doc(db, 'posts', post.id), {
      commentsCount: (post.commentsCount || 0) + 1
    });
    
    // Trigger notification
    createNotification(post.authorUid, 'comment', {
      postId: post.id,
      postImage: post.imageUrl || (post.imageUrls?.[0] || ''),
      text: `commented: ${comment.substring(0, 30)}${comment.length > 30 ? '...' : ''}`
    });

    setComment('');
  };

  const [showCommentModal, setShowCommentModal] = useState(false);

  return (
    <div className="bg-black border-b sm:border border-gray-800 sm:rounded-lg pb-4 mb-4 text-white">
      {/* Header */}
      <div className="flex items-center justify-between p-3">
        <Link to={`/profile/${post.authorUsername}`} className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-full bg-zinc-800 overflow-hidden">
            {post.authorProfilePic ? <img src={post.authorProfilePic} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <User className="w-full h-full p-1 text-gray-500"/>}
          </div>
          <div className="flex items-center space-x-1">
            <span className="font-semibold text-sm">{post.authorUsername}</span>
            {(authorDoc?.isVerified || authorDoc?.role === 'admin') && (
              <svg aria-label="Verified" className="w-3 h-3 text-[#0095f6]" fill="currentColor" viewBox="0 0 40 40"><path d="M19.998 3.028c-8.267 0-14.97 6.703-14.97 14.97s6.703 14.97 14.97 14.97 14.97-6.703 14.97-14.97-6.703-14.97-14.97-14.97zm7.693 12.721L21.49 22.39a.802.802 0 01-1.136 0l-3.954-3.954a.802.802 0 011.135-1.135l3.387 3.387 5.659-5.659a.802.802 0 011.135 1.135z"></path></svg>
            )}
          </div>
        </Link>
        <div className="flex items-center space-x-2">
          {canDelete && (
            <Trash2 
              onClick={handleDelete} 
              className="w-5 h-5 text-gray-500 hover:text-red-500 cursor-pointer transition-colors" 
            />
          )}
          <MoreHorizontal className="w-5 h-5 cursor-pointer" />
        </div>
      </div>
      
      {/* Media Content */}
      <div className="w-full bg-black flex items-center justify-center relative group overflow-hidden aspect-square sm:aspect-auto sm:min-h-[400px]">
        {post.type === 'reel' || post.videoUrl ? (
          <video
            src={post.videoUrl}
            className="w-full h-full object-contain"
            controls
            loop
            playsInline
          />
        ) : (
          <AnimatePresence initial={false} mode="wait">
            <motion.img
              key={currentImageIndex}
              src={imageUrls[currentImageIndex]}
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -100 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(e, { offset, velocity }) => {
                const swipe = offset.x;
                if (swipe < -50 && currentImageIndex < imageUrls.length - 1) {
                  setCurrentImageIndex(prev => prev + 1);
                } else if (swipe > 50 && currentImageIndex > 0) {
                  setCurrentImageIndex(prev => prev - 1);
                }
              }}
              className="w-full h-full object-contain cursor-grab active:cursor-grabbing"
              referrerPolicy="no-referrer"
            />
          </AnimatePresence>
        )}
        
        {post.type !== 'reel' && !post.videoUrl && imageUrls.length > 1 && (
          <>
            {currentImageIndex > 0 && (
              <button 
                onClick={() => setCurrentImageIndex(prev => prev - 1)}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 rounded-full p-1 shadow hover:bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity z-10"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            {currentImageIndex < imageUrls.length - 1 && (
              <button 
                onClick={() => setCurrentImageIndex(prev => prev + 1)}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 rounded-full p-1 shadow hover:bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity z-10"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-1.5 z-10">
              {imageUrls.map((_, i) => (
                <div 
                  key={i} 
                  className={`w-1.5 h-1.5 rounded-full transition-all ${i === currentImageIndex ? 'bg-[#0095f6]' : 'bg-white/60'}`} 
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Actions */}
      <div className="p-3 pb-1">
        <div className="flex items-center justify-between mb-2">
          <div className="flex space-x-4">
            <Heart 
              onClick={handleLike} 
              className={`w-6 h-6 cursor-pointer transition-colors ${isLiked ? 'fill-red-500 text-red-500' : 'hover:text-gray-400'}`} 
            />
            <MessageCircle 
              onClick={() => setShowCommentModal(true)} 
              className="w-6 h-6 hover:text-gray-400 cursor-pointer" 
            />
            <Send onClick={handleShare} className="w-6 h-6 hover:text-gray-400 cursor-pointer" />
          </div>
          <Bookmark 
            onClick={handleSave} 
            className={`w-6 h-6 cursor-pointer transition-colors ${isSaved ? 'fill-white text-white' : 'hover:text-gray-400'}`} 
          />
        </div>
        <div className="font-semibold text-sm mb-1">{post.likesCount || 0} likes</div>
        <div className="text-sm">
          <Link to={`/profile/${post.authorUsername}`} className="font-semibold mr-2">{post.authorUsername}</Link>
          {post.caption}
        </div>
        {comments.length > 0 && (
          <div className="mt-2 space-y-1">
            {comments.map(c => (
              <div key={c.id} className="text-sm flex items-center justify-between group">
                <div>
                  <span className="font-semibold mr-2">{c.authorUsername}</span>
                  {c.text}
                </div>
                {(isAdmin || c.authorId === auth.currentUser?.uid || post.authorUid === auth.currentUser?.uid) && (
                  <Trash2 
                    onClick={() => handleDeleteComment(c.id)} 
                    className="w-3 h-3 text-gray-700 hover:text-red-500 cursor-pointer opacity-0 group-hover:opacity-100 transition-all" 
                  />
                )}
              </div>
            ))}
          </div>
        )}
        <div 
          onClick={() => setShowCommentModal(true)}
          className="text-gray-400 text-sm mt-1 cursor-pointer"
        >
          View all {post.commentsCount || 0} comments
        </div>
      </div>
      {/* Add Comment */}
      <form onSubmit={handleComment} className="px-3 pt-2 border-t border-zinc-900 flex items-center mt-2 hidden sm:flex">
        <input 
          ref={commentInputRef}
          type="text" 
          placeholder="Add a comment..." 
          className="flex-1 text-sm outline-none bg-transparent text-white" 
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        <button type="submit" className={`font-semibold text-sm ${comment.trim() ? 'text-[#0095f6]' : 'text-blue-200 opacity-50'}`} disabled={!comment.trim()}>Post</button>
      </form>

      {/* Comment Modal */}
      <AnimatePresence>
        {showCommentModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-10">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCommentModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-black w-full max-w-[1000px] h-full max-h-[800px] rounded-xl overflow-hidden flex flex-col md:flex-row relative z-10 shadow-2xl border border-gray-800"
            >
              {/* Left side: Media */}
              <div className="md:w-3/5 bg-black flex items-center justify-center relative group">
                {post.type === 'reel' || post.videoUrl ? (
                  <video
                    src={post.videoUrl}
                    className="w-full h-full object-contain"
                    controls
                    autoPlay
                    loop
                    playsInline
                  />
                ) : (
                  <>
                    <img 
                      src={imageUrls[currentImageIndex]} 
                      alt="post" 
                      className="w-full h-full object-contain" 
                      referrerPolicy="no-referrer" 
                    />
                    {imageUrls.length > 1 && (
                      <>
                        {currentImageIndex > 0 && (
                          <button onClick={() => setCurrentImageIndex(prev => prev - 1)} className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 rounded-full p-1 shadow hover:bg-black/70 transition-colors"><ChevronLeft className="w-5 h-5" /></button>
                        )}
                        {currentImageIndex < imageUrls.length - 1 && (
                          <button onClick={() => setCurrentImageIndex(prev => prev + 1)} className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 rounded-full p-1 shadow hover:bg-black/70 transition-colors"><ChevronRight className="w-5 h-5" /></button>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>

              {/* Right side: Comments */}
              <div className="md:w-2/5 flex flex-col bg-black">
                <div className="p-4 border-b border-gray-800 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 overflow-hidden">
                      {post.authorProfilePic ? <img src={post.authorProfilePic} className="w-full h-full object-cover" /> : <User className="w-full h-full p-1 text-gray-500"/>}
                    </div>
                    <span className="font-semibold text-sm">{post.authorUsername}</span>
                  </div>
                  <button onClick={() => setShowCommentModal(false)}><X className="w-5 h-5" /></button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  <div className="flex space-x-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 overflow-hidden flex-shrink-0">
                      {post.authorProfilePic ? <img src={post.authorProfilePic} className="w-full h-full object-cover" /> : <User className="w-full h-full p-1 text-gray-500"/>}
                    </div>
                    <div className="text-sm">
                      <span className="font-semibold mr-2">{post.authorUsername}</span>
                      {post.caption}
                    </div>
                  </div>
                  
                  {/* All comments */}
                  <CommentsList postId={post.id} postAuthorUid={post.authorUid} isAdmin={isAdmin} />
                </div>

                <div className="p-4 border-t border-gray-800">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex space-x-4">
                      <Heart onClick={handleLike} className={`w-6 h-6 cursor-pointer ${isLiked ? 'fill-red-500 text-red-500' : ''}`} />
                      <MessageCircle className="w-6 h-6" />
                      <Send onClick={handleShare} className="w-6 h-6" />
                    </div>
                    <Bookmark onClick={handleSave} className={`w-6 h-6 cursor-pointer ${isSaved ? 'fill-white text-white' : ''}`} />
                  </div>
                  <div className="font-semibold text-sm mb-2">{post.likesCount || 0} likes</div>
                  
                  <form onSubmit={handleComment} className="flex items-center space-x-2">
                    <input 
                      type="text" 
                      placeholder="Add a comment..." 
                      className="flex-1 text-sm outline-none bg-transparent text-white" 
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                    />
                    <button type="submit" className="text-[#0095f6] font-semibold text-sm" disabled={!comment.trim()}>Post</button>
                  </form>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const CommentsList = ({ postId, postAuthorUid, isAdmin }: any) => {
  const [comments, setComments] = useState<any[]>([]);

  useEffect(() => {
    const q = query(collection(db, `posts/${postId}/comments`), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, [postId]);

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteDoc(doc(db, `posts/${postId}/comments`, commentId));
      await updateDoc(doc(db, 'posts', postId), {
        commentsCount: increment(-1)
      });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="space-y-4">
      {comments.map(c => (
        <div key={c.id} className="flex space-x-3 group">
          <div className="w-8 h-8 rounded-full bg-zinc-800 overflow-hidden flex-shrink-0">
            <User className="w-full h-full p-1 text-gray-500"/>
          </div>
          <div className="flex-1">
            <div className="text-sm">
              <span className="font-semibold mr-2">{c.authorUsername}</span>
              {c.text}
            </div>
            <div className="flex items-center space-x-3 mt-1 text-xs text-gray-500">
              <span>{c.createdAt?.toDate ? c.createdAt.toDate().toLocaleDateString() : 'Just now'}</span>
              {(isAdmin || c.authorId === auth.currentUser?.uid || postAuthorUid === auth.currentUser?.uid) && (
                <button onClick={() => handleDeleteComment(c.id)} className="hover:text-red-500">Delete</button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

const Timeline = () => {
  const [posts, setPosts] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPosts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const fetchSuggestions = async () => {
      const usersSnap = await getDocs(query(collection(db, 'users'), limit(5)));
      setSuggestions(usersSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchSuggestions();

    return unsubscribe;
  }, []);

  return (
    <div className="flex justify-center mt-0 sm:mt-8">
      <div className="w-full max-w-[470px] space-y-0 sm:space-y-4">
        {/* Stories */}
        <div className="bg-black border-b sm:border border-gray-800 sm:rounded-lg p-4 flex space-x-4 overflow-x-auto hide-scrollbar mb-4 sm:mb-0">
          {suggestions.map(u => (
            <Link to={`/profile/${u.username}`} key={u.id} className="flex flex-col items-center space-y-1 min-w-[64px] cursor-pointer">
              <div className="w-16 h-16 rounded-full p-[2px] bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500">
                <div className="w-full h-full bg-black rounded-full border-2 border-black overflow-hidden">
                  {u.profilePicUrl ? <img src={u.profilePicUrl} alt="story" className="w-full h-full object-cover" /> : <User className="w-full h-full p-2 text-gray-500" />}
                </div>
              </div>
              <span className="text-xs truncate w-16 text-center text-white">{u.username}</span>
            </Link>
          ))}
        </div>

        {/* Posts */}
        {posts.map(post => <PostCard key={post.id} post={post} />)}
      </div>
      
      {/* Suggestions Sidebar (Desktop only) */}
      <div className="hidden xl:block w-[320px] ml-16 mt-8">
        <div className="flex items-center justify-between mb-4">
          <span className="text-gray-400 font-semibold text-sm">Suggested for you</span>
          <button className="text-xs font-semibold text-white">See All</button>
        </div>
        {suggestions.map(u => (
          <div key={u.id} className="flex items-center justify-between mb-3">
            <Link to={`/profile/${u.username}`} className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-zinc-800 overflow-hidden">
                {u.profilePicUrl ? <img src={u.profilePicUrl} className="w-full h-full object-cover"/> : <User className="w-full h-full p-1 text-gray-500"/>}
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-sm text-white">{u.username}</span>
                <span className="text-xs text-gray-500">Suggested for you</span>
              </div>
            </Link>
            <button className="text-[#0095f6] text-xs font-semibold">Follow</button>
          </div>
        ))}
      </div>
    </div>
  );
};

const UserListModal = ({ title, userIds, onClose }: any) => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUsers = async () => {
      if (!userIds || userIds.length === 0) {
        setUsers([]);
        setLoading(false);
        return;
      }
      try {
        // Firestore 'in' query supports up to 10 elements. 
        // For simplicity, we'll fetch the first 10 or do multiple fetches if needed.
        // For a real app, we'd handle pagination.
        const q = query(collection(db, 'users'), where('uid', 'in', userIds.slice(0, 10)));
        const snap = await getDocs(q);
        setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (error) {
        console.error("Error fetching users for list:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [userIds]);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80"
      />
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-black w-full max-w-[400px] rounded-xl overflow-hidden relative z-10 flex flex-col max-h-[400px] border border-gray-800"
      >
        <div className="p-4 border-b border-gray-800 flex items-center justify-between text-white">
          <div className="w-6" />
          <span className="font-bold">{title}</span>
          <button onClick={onClose}><X className="w-6 h-6" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {loading ? (
            <div className="flex justify-center p-4 text-gray-400">Loading...</div>
          ) : users.length === 0 ? (
            <div className="text-center p-4 text-gray-500 text-sm">No users found.</div>
          ) : (
            users.map(u => (
              <Link 
                key={u.id} 
                to={`/profile/${u.username}`} 
                onClick={onClose}
                className="flex items-center p-3 hover:bg-zinc-900 rounded-lg transition-colors text-white"
              >
                <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden mr-3">
                  {u.profilePicUrl ? <img src={u.profilePicUrl} className="w-full h-full object-cover" /> : <User className="w-full h-full p-2 text-gray-500" />}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold">{u.username}</span>
                  <span className="text-xs text-gray-500">{u.fullName || u.username}</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
};

const ProfilePage = ({ currentUser }: any) => {
  const { username } = useParams();
  const targetUsername = username || currentUser.email?.split('@')[0];
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState<any[]>([]);
  const [savedPosts, setSavedPosts] = useState<any[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [activeTab, setActiveTab] = useState<'POSTS' | 'SAVED'>('POSTS');
  const [showFollowers, setShowFollowers] = useState(false);
  const [showFollowing, setShowFollowing] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      const q = query(collection(db, 'users'), where('username', '==', targetUsername.toLowerCase()));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const data = snap.docs[0].data();
        setProfile({ id: snap.docs[0].id, ...data });
        setIsFollowing(data.followers?.includes(currentUser.uid));
        
        // Fetch saved posts if it's own profile
        if (targetUsername.toLowerCase() === currentUser.email?.split('@')[0] && data.savedPosts?.length > 0) {
          try {
            const savedQ = query(collection(db, 'posts'), where('__name__', 'in', data.savedPosts.slice(0, 10)));
            const savedSnap = await getDocs(savedQ);
            setSavedPosts(savedSnap.docs.map(d => ({ id: d.id, ...d.data() })));
          } catch (e) {
            console.error("Error fetching saved posts:", e);
          }
        }
      }
      setLoading(false);
    };
    fetchProfile();

    const postsQ = query(collection(db, 'posts'), where('authorUsername', '==', targetUsername.toLowerCase()));
    const unsub = onSnapshot(postsQ, (snap) => {
      const sorted = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setPosts(sorted);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'posts');
    });
    return unsub;
  }, [targetUsername, currentUser.uid]);

  const handleFollow = async () => {
    if (!profile) return;
    const targetRef = doc(db, 'users', profile.id);
    const currentRef = doc(db, 'users', currentUser.uid);
    
    if (isFollowing) {
      await updateDoc(targetRef, { followers: arrayRemove(currentUser.uid) });
      await updateDoc(currentRef, { following: arrayRemove(profile.id) });
      setIsFollowing(false);
      setProfile({ ...profile, followers: profile.followers.filter((id: string) => id !== currentUser.uid) });
    } else {
      await updateDoc(targetRef, { followers: arrayUnion(currentUser.uid) });
      await updateDoc(currentRef, { following: arrayUnion(profile.id) });
      setIsFollowing(true);
      setProfile({ ...profile, followers: [...(profile.followers || []), currentUser.uid] });
      
      // Trigger notification
      await createNotification(profile.id, 'follow');
    }
  };

  const handleMessage = async () => {
    if (!profile) return;
    const chatId = [currentUser.uid, profile.id].sort().join('_');
    const chatRef = doc(db, 'conversations', chatId);
    
    try {
      const chatSnap = await getDoc(chatRef);
      
      if (!chatSnap.exists()) {
        await setDoc(chatRef, {
          participants: [currentUser.uid, profile.id],
          lastMessage: '',
          updatedAt: serverTimestamp(),
          participantDetails: {
            [currentUser.uid]: { username: currentUser.email?.split('@')[0] || 'User', profilePicUrl: currentUser.photoURL || '' },
            [profile.id]: { username: profile.username || 'User', profilePicUrl: profile.profilePicUrl || '' }
          }
        });
      }
      navigate(`/direct/t/${chatId}`);
    } catch (error) {
      console.error("Error creating/fetching chat:", error);
    }
  };

  if (loading) return <div className="flex justify-center mt-20">Loading...</div>;
  if (!profile) return (
    <div className="flex flex-col items-center justify-center mt-20 space-y-4">
      <h2 className="text-2xl font-bold">Sorry, this page isn't available.</h2>
      <p className="text-gray-500">The link you followed may be broken, or the page may have been removed. <Link to="/" className="text-[#0095f6]">Go back to 83gram.</Link></p>
    </div>
  );

  const isOwnProfile = targetUsername.toLowerCase() === currentUser.email?.split('@')[0];
  const isFollower = profile?.following?.includes(currentUser.uid);
  const displayPosts = activeTab === 'POSTS' ? posts : savedPosts;

  return (
    <div className="max-w-[935px] mx-auto pt-8 px-4 text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row mb-12 border-b border-gray-800 pb-12">
        <div className="md:w-1/3 flex justify-center mb-6 md:mb-0">
          <div className="w-20 h-20 md:w-36 md:h-36 rounded-full bg-zinc-800 overflow-hidden border border-gray-800">
            {profile.profilePicUrl ? <img src={profile.profilePicUrl} className="w-full h-full object-cover" /> : <User className="w-full h-full p-4 text-gray-500" />}
          </div>
        </div>
        <div className="md:w-2/3 flex flex-col space-y-4">
          <div className="flex flex-col md:flex-row md:items-center space-y-3 md:space-y-0 md:space-x-4">
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-light">{profile.username}</h2>
              {(profile.isVerified || profile.role === 'admin') && (
                <svg aria-label="Verified" className="w-4 h-4 text-[#0095f6]" fill="currentColor" viewBox="0 0 40 40"><path d="M19.998 3.028c-8.267 0-14.97 6.703-14.97 14.97s6.703 14.97 14.97 14.97 14.97-6.703 14.97-14.97-6.703-14.97-14.97-14.97zm7.693 12.721L21.49 22.39a.802.802 0 01-1.136 0l-3.954-3.954a.802.802 0 011.135-1.135l3.387 3.387 5.659-5.659a.802.802 0 011.135 1.135z"></path></svg>
              )}
              {profile.role === 'admin' && (
                <span className="bg-blue-900 text-blue-200 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">Admin</span>
              )}
            </div>
            <div className="flex space-x-2">
              {isOwnProfile ? (
                <>
                  <Link to="/edit-profile" className="bg-zinc-900 hover:bg-zinc-800 px-4 py-1.5 rounded-lg font-semibold text-sm transition-colors">Edit profile</Link>
                  <button onClick={() => alert('Archive feature coming soon!')} className="bg-zinc-900 hover:bg-zinc-800 px-4 py-1.5 rounded-lg font-semibold text-sm transition-colors">View archive</button>
                  <Link to="/settings">
                    <Settings className="w-6 h-6 ml-2 cursor-pointer hover:text-gray-400 transition-colors" />
                  </Link>
                </>
              ) : (
                <>
                  <button onClick={handleFollow} className={`${isFollowing ? 'bg-zinc-900 text-white' : 'bg-[#0095f6] text-white'} hover:opacity-80 px-6 py-1.5 rounded-lg font-semibold text-sm transition-colors`}>
                    {isFollowing ? 'Following' : (isFollower ? 'Follow Back' : 'Follow')}
                  </button>
                  <button onClick={handleMessage} className="bg-zinc-900 hover:bg-zinc-800 px-4 py-1.5 rounded-lg font-semibold text-sm transition-colors">Message</button>
                </>
              )}
            </div>
          </div>
          <div className="hidden md:flex space-x-10">
            <div><span className="font-semibold">{posts.length}</span> posts</div>
            <div onClick={() => setShowFollowers(true)} className="cursor-pointer hover:opacity-70 transition-opacity">
              <span className="font-semibold">{profile.followers?.length || 0}</span> followers
            </div>
            <div onClick={() => setShowFollowing(true)} className="cursor-pointer hover:opacity-70 transition-opacity">
              <span className="font-semibold">{profile.following?.length || 0}</span> following
            </div>
          </div>
          <div className="text-sm">
            <div className="font-semibold">{profile.fullName || profile.username}</div>
            <div className="whitespace-pre-wrap">{profile.bio}</div>
          </div>
        </div>
      </div>

      {/* Mobile Stats */}
      <div className="flex md:hidden justify-around border-t border-gray-800 py-3 mb-4 text-sm">
        <div className="flex flex-col items-center"><span className="font-semibold">{posts.length}</span> <span className="text-gray-500">posts</span></div>
        <div onClick={() => setShowFollowers(true)} className="flex flex-col items-center cursor-pointer">
          <span className="font-semibold">{profile.followers?.length || 0}</span> <span className="text-gray-500">followers</span>
        </div>
        <div onClick={() => setShowFollowing(true)} className="flex flex-col items-center cursor-pointer">
          <span className="font-semibold">{profile.following?.length || 0}</span> <span className="text-gray-500">following</span>
        </div>
      </div>

      <AnimatePresence>
        {showFollowers && (
          <UserListModal 
            title="Followers" 
            userIds={profile.followers} 
            onClose={() => setShowFollowers(false)} 
          />
        )}
        {showFollowing && (
          <UserListModal 
            title="Following" 
            userIds={profile.following} 
            onClose={() => setShowFollowing(false)} 
          />
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="flex justify-center space-x-12 text-xs font-semibold tracking-widest text-gray-500 border-t border-gray-800 -mt-[1px]">
        <div 
          onClick={() => setActiveTab('POSTS')}
          className={`py-4 border-t flex items-center cursor-pointer transition-colors ${activeTab === 'POSTS' ? 'border-white text-white' : 'border-transparent'}`}
        >
          <PlusSquare className="w-3 h-3 mr-2"/> POSTS
        </div>
        {isOwnProfile && (
          <div 
            onClick={() => setActiveTab('SAVED')}
            className={`py-4 border-t flex items-center cursor-pointer transition-colors ${activeTab === 'SAVED' ? 'border-white text-white' : 'border-transparent'}`}
          >
            <Bookmark className="w-3 h-3 mr-2"/> SAVED
          </div>
        )}
        <div className="py-4 border-t border-transparent flex items-center cursor-pointer"><User className="w-3 h-3 mr-2"/> TAGGED</div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-3 gap-1 md:gap-8">
        {displayPosts.map(post => (
          <div key={post.id} className="aspect-square bg-zinc-900 group relative cursor-pointer">
            {post.type === 'reel' || post.videoUrl ? (
              <video src={post.videoUrl} className="w-full h-full object-cover" />
            ) : post.imageUrl ? (
              <img src={post.imageUrl} alt="post" className="w-full h-full object-cover" />
            ) : null}
            
            {post.type === 'reel' || post.videoUrl ? (
              <div className="absolute top-2 right-2 text-white drop-shadow-md">
                <Film className="w-5 h-5" />
              </div>
            ) : post.imageUrls && post.imageUrls.length > 1 ? (
              <div className="absolute top-2 right-2 text-white drop-shadow-md">
                <Layers className="w-5 h-5" />
              </div>
            ) : null}
            
            <div className="absolute inset-0 bg-black/30 hidden group-hover:flex items-center justify-center space-x-6 text-white font-bold">
              <div className="flex items-center"><Heart className="w-5 h-5 mr-2 fill-white"/> {post.likesCount || 0}</div>
              <div className="flex items-center"><MessageCircle className="w-5 h-5 mr-2 fill-white"/> {post.commentsCount || 0}</div>
            </div>
          </div>
        ))}
      </div>
      {displayPosts.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-gray-500">
          <div className="w-16 h-16 rounded-full border-2 border-gray-800 flex items-center justify-center mb-4">
            {activeTab === 'POSTS' ? <PlusSquare className="w-8 h-8" /> : <Bookmark className="w-8 h-8" />}
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">{activeTab === 'POSTS' ? 'No Posts Yet' : 'No Saved Posts'}</h3>
          <p className="text-sm">{activeTab === 'POSTS' ? 'When you share photos, they will appear on your profile.' : 'Saved photos and videos will appear here.'}</p>
        </div>
      )}
    </div>
  );
};

const EditProfilePage = ({ user }: any) => {
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [currentPicUrl, setCurrentPicUrl] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      const docSnap = await getDoc(doc(db, 'users', user.uid));
      if (docSnap.exists()) {
        const data = docSnap.data();
        setUsername(data.username || '');
        setFullName(data.fullName || '');
        setBio(data.bio || '');
        setCurrentPicUrl(data.profilePicUrl || '');
      }
    };
    fetchProfile();
  }, [user.uid]);

  const handleUpdate = async () => {
    let newPicUrl = currentPicUrl;
    if (profilePic) {
      const cloudName = 'dsew8ylqd';
      const uploadPreset = 'classten';
      const formData = new FormData();
      formData.append('file', profilePic);
      formData.append('upload_preset', uploadPreset);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: formData });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Cloudinary error: ${res.status} ${text}`);
      }
      const data = await res.json();
      newPicUrl = data.secure_url;
    }

    await updateDoc(doc(db, 'users', user.uid), {
      username: username.toLowerCase(),
      fullName,
      bio,
      profilePicUrl: newPicUrl
    });
    navigate(`/profile/${username}`);
  };

  return (
    <div className="max-w-[700px] mx-auto mt-8 bg-black border border-gray-800 rounded-lg flex flex-col md:flex-row text-white">
      <div className="md:w-1/4 border-r border-gray-800 flex flex-col">
        <button className="p-4 text-left font-semibold border-l-2 border-white bg-zinc-900">Edit profile</button>
        <button className="p-4 text-left hover:bg-zinc-900 transition-colors">Professional account</button>
        <button className="p-4 text-left hover:bg-zinc-900 transition-colors">Notifications</button>
      </div>
      <div className="md:w-3/4 p-8 flex flex-col space-y-6">
        <div className="flex items-center space-x-6 bg-zinc-900 p-4 rounded-xl">
          <div className="w-16 h-16 rounded-full bg-zinc-800 overflow-hidden">
            {currentPicUrl ? <img src={currentPicUrl} className="w-full h-full object-cover"/> : <User className="w-full h-full p-2 text-gray-500"/>}
          </div>
          <div className="flex flex-col">
            <div className="font-semibold">{username}</div>
            <label className="text-[#0095f6] font-semibold text-sm cursor-pointer hover:text-white transition-colors">
              Change profile photo
              <input type="file" className="hidden" onChange={(e) => setProfilePic(e.target.files?.[0])} accept="image/*" />
            </label>
          </div>
        </div>
        
        <div className="flex flex-col space-y-1">
          <label className="font-semibold text-sm">Name</label>
          <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} className="bg-zinc-900 border border-gray-800 rounded p-2 text-sm focus:border-gray-600 outline-none" />
        </div>
        <div className="flex flex-col space-y-1">
          <label className="font-semibold text-sm">Username</label>
          <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="bg-zinc-900 border border-gray-800 rounded p-2 text-sm focus:border-gray-600 outline-none" />
        </div>
        <div className="flex flex-col space-y-1">
          <label className="font-semibold text-sm">Bio</label>
          <textarea value={bio} onChange={e => setBio(e.target.value)} className="bg-zinc-900 border border-gray-800 rounded p-2 text-sm focus:border-gray-600 outline-none resize-none h-20" />
        </div>
        
        <div className="flex justify-end">
          <button onClick={handleUpdate} className="bg-[#0095f6] text-white rounded-lg py-1.5 px-4 font-semibold text-sm w-32 hover:bg-[#1877f2] transition-colors">Submit</button>
        </div>
      </div>
    </div>
  );
};

const SearchPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [explorePosts, setExplorePosts] = useState<any[]>([]);

  useEffect(() => {
    const fetchExplore = async () => {
      const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      setExplorePosts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchExplore();
  }, []);

  const handleSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchTerm(val);
    if (val.length > 0) {
      const q = query(collection(db, 'users'), where('username', '>=', val.toLowerCase()), where('username', '<=', val.toLowerCase() + '\uf8ff'));
      const snap = await getDocs(q);
      setResults(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } else {
      setResults([]);
    }
  };

  return (
    <div className="max-w-[935px] mx-auto pt-8 px-4 text-white">
      <div className="mb-8 max-w-[400px] mx-auto relative">
        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
          <Search className="w-4 h-4 text-gray-500" />
        </div>
        <input type="text" placeholder="Search" value={searchTerm} onChange={handleSearch} className="w-full bg-zinc-900 border border-gray-800 rounded-lg py-2 pl-10 pr-4 focus:outline-none focus:border-gray-600" />
        
        {searchTerm && (
          <div className="absolute top-12 left-0 w-full bg-black border border-gray-800 rounded-lg shadow-2xl z-50 max-h-[300px] overflow-y-auto">
            {results.length > 0 ? results.map(u => (
              <Link key={u.id} to={`/profile/${u.username}`} className="flex items-center p-3 hover:bg-zinc-900 transition-colors">
                <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden mr-3">
                  {u.profilePicUrl ? <img src={u.profilePicUrl} className="w-full h-full object-cover"/> : <User className="w-full h-full p-2 text-gray-500"/>}
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm">{u.username}</span>
                  <span className="text-gray-500 text-sm">{u.fullName}</span>
                </div>
              </Link>
            )) : <div className="p-4 text-gray-500 text-center text-sm">No results found.</div>}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1 md:gap-8">
        {explorePosts.map(post => (
          <div key={post.id} className="aspect-square bg-zinc-900 group relative cursor-pointer">
            {post.type === 'reel' || post.videoUrl ? (
              <video src={post.videoUrl} className="w-full h-full object-cover" />
            ) : post.imageUrl ? (
              <img src={post.imageUrl} alt="post" className="w-full h-full object-cover" />
            ) : null}
            
            {post.type === 'reel' || post.videoUrl ? (
              <div className="absolute top-2 right-2 text-white drop-shadow-md">
                <Film className="w-5 h-5" />
              </div>
            ) : post.imageUrls && post.imageUrls.length > 1 ? (
              <div className="absolute top-2 right-2 text-white drop-shadow-md">
                <Layers className="w-5 h-5" />
              </div>
            ) : null}
            
            <div className="absolute inset-0 bg-black/30 hidden group-hover:flex items-center justify-center space-x-6 text-white font-bold">
              <div className="flex items-center"><Heart className="w-5 h-5 mr-2 fill-white"/> {post.likesCount || 0}</div>
              <div className="flex items-center"><MessageCircle className="w-5 h-5 mr-2 fill-white"/> {post.commentsCount || 0}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const UploadPage = ({ user }: any) => {
  const [files, setFiles] = useState<File[]>([]);
  const [caption, setCaption] = useState('');
  const [previews, setPreviews] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadType, setUploadType] = useState<'post' | 'reel'>('post');
  const navigate = useNavigate();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []) as File[];
    if (selected.length > 0) {
      // Check file sizes (max 30MB)
      const oversizedFiles = selected.filter(f => f.size > 30 * 1024 * 1024);
      if (oversizedFiles.length > 0) {
        alert('Some files are too large. Maximum file size is 30MB.');
        return;
      }

      if (uploadType === 'reel') {
        const videoFile = selected[0];
        if (videoFile.type.startsWith('video/')) {
          setFiles([videoFile]);
          setPreviews([URL.createObjectURL(videoFile)]);
        } else {
          alert('Please select a valid video file for reels.');
        }
      } else {
        const imageFiles = selected.filter(f => f.type.startsWith('image/'));
        setFiles(prev => [...prev, ...imageFiles]);
        const newPreviews = imageFiles.map(f => URL.createObjectURL(f));
        setPreviews(prev => [...prev, ...newPreviews]);
      }
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => prev.filter((_, i) => i !== index));
    if (currentIndex >= previews.length - 1) {
      setCurrentIndex(Math.max(0, previews.length - 2));
    }
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setIsUploading(true);
    
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const profilePicUrl = userDoc.exists() ? userDoc.data().profilePicUrl : '';

      if (uploadType === 'reel') {
        const formData = new FormData();
        formData.append('video', files[0]);
        
        const res = await fetch('/api/upload-reel', {
          method: 'POST',
          body: formData
        });
        
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Failed to upload reel: ${res.status} ${text}`);
        }
        const data = await res.json();
        
        await addDoc(collection(db, 'posts'), {
          type: 'reel',
          authorUid: user.uid,
          authorUsername: user.email?.split('@')[0],
          authorProfilePic: profilePicUrl,
          videoUrl: data.url,
          caption,
          likesCount: 0,
          commentsCount: 0,
          createdAt: serverTimestamp()
        });
        navigate('/reels');
      } else {
        const cloudName = 'dsew8ylqd';
        const uploadPreset = 'classten';
        
        const uploadPromises = files.map(async (file) => {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('upload_preset', uploadPreset);
          const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: formData });
          if (!res.ok) {
            const text = await res.text();
            throw new Error(`Cloudinary error: ${res.status} ${text}`);
          }
          const data = await res.json();
          return data.secure_url;
        });

        const imageUrls = await Promise.all(uploadPromises);
        
        await addDoc(collection(db, 'posts'), {
          type: 'post',
          authorUid: user.uid,
          authorUsername: user.email?.split('@')[0],
          authorProfilePic: profilePicUrl,
          imageUrl: imageUrls[0], // Primary image
          imageUrls: imageUrls,   // All images
          caption,
          likesCount: 0,
          commentsCount: 0,
          createdAt: serverTimestamp()
        });
        navigate('/');
      }
    } catch (error) {
      console.error(error);
      alert('Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex justify-center items-center h-[80vh] px-4 text-white">
      <div className="bg-black border border-gray-800 rounded-xl w-full max-w-[900px] flex flex-col overflow-hidden shadow-2xl">
        <div className="border-b border-gray-800 p-3 flex justify-between items-center font-semibold">
          <button onClick={() => navigate(-1)} className="text-sm hover:text-gray-400 transition-colors">Cancel</button>
          <div className="flex space-x-4">
            <button 
              onClick={() => { setUploadType('post'); setFiles([]); setPreviews([]); }}
              className={`pb-1 ${uploadType === 'post' ? 'border-b-2 border-white' : 'text-gray-500'}`}
            >
              Post
            </button>
            <button 
              onClick={() => { setUploadType('reel'); setFiles([]); setPreviews([]); }}
              className={`pb-1 ${uploadType === 'reel' ? 'border-b-2 border-white' : 'text-gray-500'}`}
            >
              Reel
            </button>
          </div>
          {files.length > 0 ? (
            <button 
              onClick={handleUpload} 
              disabled={isUploading}
              className={`text-[#0095f6] hover:text-white font-bold transition-colors ${isUploading ? 'opacity-50' : ''}`}
            >
              {isUploading ? 'Uploading...' : 'Share'}
            </button>
          ) : <div className="w-10"></div>}
        </div>
        <div className="flex flex-col md:flex-row h-[500px]">
          <div className="md:w-2/3 bg-zinc-900 flex items-center justify-center border-r border-gray-800 relative group">
            {previews.length > 0 ? (
              <>
                {uploadType === 'reel' ? (
                  <video src={previews[0]} controls className="w-full h-full object-contain bg-black" />
                ) : (
                  <img src={previews[currentIndex]} alt="preview" className="w-full h-full object-contain bg-black" />
                )}
                
                {previews.length > 1 && (
                  <>
                    {currentIndex > 0 && (
                      <button 
                        onClick={() => setCurrentIndex(prev => prev - 1)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 rounded-full p-1 shadow hover:bg-black transition-colors"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                    )}
                    {currentIndex < previews.length - 1 && (
                      <button 
                        onClick={() => setCurrentIndex(prev => prev + 1)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 rounded-full p-1 shadow hover:bg-black transition-colors"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    )}
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-1.5">
                      {previews.map((_, i) => (
                        <div key={i} className={`w-1.5 h-1.5 rounded-full ${i === currentIndex ? 'bg-[#0095f6]' : 'bg-white/60'}`} />
                      ))}
                    </div>
                  </>
                )}
                
                <button 
                  onClick={() => removeFile(currentIndex)}
                  className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1 hover:bg-black/70"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center p-4 w-full">
                <span className="text-2xl font-light mb-8">Create new</span>
                <div className="flex space-x-6 mb-8">
                  <div 
                    onClick={() => setUploadType('post')}
                    className={`flex flex-col items-center justify-center w-32 h-32 rounded-xl border-2 cursor-pointer transition-colors ${uploadType === 'post' ? 'border-white bg-zinc-800' : 'border-gray-800 hover:border-gray-600'}`}
                  >
                    <Image className="w-10 h-10 mb-2" />
                    <span className="font-semibold">Post</span>
                  </div>
                  <div 
                    onClick={() => setUploadType('reel')}
                    className={`flex flex-col items-center justify-center w-32 h-32 rounded-xl border-2 cursor-pointer transition-colors ${uploadType === 'reel' ? 'border-white bg-zinc-800' : 'border-gray-800 hover:border-gray-600'}`}
                  >
                    <Film className="w-10 h-10 mb-2" />
                    <span className="font-semibold">Reel</span>
                  </div>
                </div>
                <label className="bg-[#0095f6] text-white px-6 py-2 rounded-lg font-semibold text-sm cursor-pointer hover:bg-[#1877f2] transition-colors">
                  Select {uploadType === 'reel' ? 'video' : 'photos'}
                  <input type="file" className="hidden" onChange={handleFileChange} accept={uploadType === 'reel' ? 'video/*' : 'image/*'} multiple={uploadType === 'post'} />
                </label>
              </div>
            )}
          </div>
          {files.length > 0 && (
            <div className="md:w-1/3 flex flex-col bg-black">
              <div className="flex items-center p-4">
                <div className="w-8 h-8 rounded-full bg-zinc-800 mr-3 overflow-hidden">
                  <User className="w-full h-full p-1 text-gray-500"/>
                </div>
                <span className="font-semibold text-sm">{user.email?.split('@')[0]}</span>
              </div>
              <textarea 
                className="w-full h-40 p-4 outline-none resize-none text-sm bg-transparent text-white" 
                placeholder="Write a caption..." 
                value={caption} 
                onChange={(e) => setCaption(e.target.value)}
              />
              {uploadType === 'post' && (
                <div className="mt-auto p-4 border-t border-gray-800">
                  <label className="flex items-center space-x-2 text-sm text-[#0095f6] cursor-pointer hover:text-white transition-colors">
                    <PlusSquare className="w-4 h-4" />
                    <span>Add more photos</span>
                    <input type="file" className="hidden" onChange={handleFileChange} accept="image/*" multiple />
                  </label>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const MessagesPage = ({ currentUser }: any) => {
  const [conversations, setConversations] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const { chatId } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(
      collection(db, 'conversations'),
      where('participants', 'array-contains', currentUser.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      const sorted = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
      setConversations(sorted);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'conversations');
    });
    return unsub;
  }, [currentUser.uid]);

  const filteredConversations = conversations.filter(conv => {
    const otherId = conv.participants.find((id: string) => id !== currentUser.uid);
    const otherUser = conv.participantDetails?.[otherId] || {};
    return otherUser.username?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="max-w-[935px] mx-auto h-[calc(100vh-60px)] md:h-[calc(100vh-40px)] bg-black border border-gray-800 rounded-lg flex overflow-hidden mt-4 text-white">
      {/* Sidebar */}
      <div className={`w-full md:w-[350px] border-r border-gray-800 flex flex-col ${chatId ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-5 border-b border-gray-800 flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-bold text-base mx-auto">{currentUser.email?.split('@')[0]}</span>
            <Edit3 className="w-6 h-6 cursor-pointer hover:text-gray-400 transition-colors" />
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input 
              type="text" 
              placeholder="Search conversations..." 
              className="w-full bg-zinc-900 rounded-lg py-2 pl-10 pr-4 text-sm outline-none border border-transparent focus:border-gray-700"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.map(conv => {
            const otherId = conv.participants.find((id: string) => id !== currentUser.uid);
            const otherUser = conv.participantDetails?.[otherId] || {};
            return (
              <Link
                key={conv.id}
                to={`/direct/t/${conv.id}`}
                className={`flex items-center p-4 hover:bg-zinc-900 transition-colors ${chatId === conv.id ? 'bg-zinc-900' : ''}`}
              >
                <div className="w-14 h-14 rounded-full bg-zinc-800 overflow-hidden mr-3">
                  {otherUser.profilePicUrl ? <img src={otherUser.profilePicUrl} className="w-full h-full object-cover" /> : <User className="w-full h-full p-2 text-gray-500" />}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{otherUser.username}</span>
                  <span className="text-xs text-gray-500 truncate w-40">{conv.lastMessage || 'Sent a message'}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Chat View */}
      <div className={`flex-1 flex flex-col ${!chatId ? 'hidden md:flex items-center justify-center' : 'flex'}`}>
        {chatId ? (
          <ChatView chatId={chatId} currentUser={currentUser} />
        ) : (
          <div className="flex flex-col items-center">
            <div className="w-24 h-24 rounded-full border-2 border-white flex items-center justify-center mb-4">
              <MessageCircle className="w-12 h-12" />
            </div>
            <h2 className="text-xl font-light">Your Messages</h2>
            <p className="text-gray-500 text-sm mt-2">Send private photos and messages to a friend.</p>
            <button onClick={() => navigate('/explore')} className="bg-[#0095f6] text-white px-4 py-1.5 rounded-lg font-semibold text-sm mt-4 hover:bg-[#1877f2] transition-colors">Send Message</button>
          </div>
        )}
      </div>
    </div>
  );
};

const ChatView = ({ chatId, currentUser }: any) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [otherUser, setOtherUser] = useState<any>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchChat = async () => {
      const chatSnap = await getDoc(doc(db, 'conversations', chatId));
      if (chatSnap.exists()) {
        const data = chatSnap.data();
        const otherId = data.participants.find((id: string) => id !== currentUser.uid);
        setOtherUser(data.participantDetails?.[otherId] || { username: 'User' });
      }
    };
    fetchChat();

    const q = query(collection(db, `conversations/${chatId}/messages`), orderBy('createdAt', 'asc'));
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `conversations/${chatId}/messages`);
    });
    return unsub;
  }, [chatId, currentUser.uid]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const msg = text;
    setText('');
    
    await addDoc(collection(db, `conversations/${chatId}/messages`), {
      senderId: currentUser.uid,
      text: msg,
      createdAt: serverTimestamp()
    });

    await updateDoc(doc(db, 'conversations', chatId), {
      lastMessage: msg,
      updatedAt: serverTimestamp()
    });
  };

  const filteredMessages = messages.filter(m => 
    m.text?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full text-white">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <div className="flex items-center">
          <div className="w-8 h-8 rounded-full bg-zinc-800 overflow-hidden mr-3">
            {otherUser?.profilePicUrl ? <img src={otherUser.profilePicUrl} className="w-full h-full object-cover" /> : <User className="w-full h-full p-1 text-gray-500" />}
          </div>
          <span className="font-bold">{otherUser?.username}</span>
        </div>
        <div className="flex items-center space-x-3">
          {showSearch && (
            <input 
              autoFocus
              type="text" 
              placeholder="Search messages..." 
              className="bg-zinc-900 border border-gray-800 rounded-lg px-3 py-1 text-xs outline-none w-32 md:w-48 transition-all"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              onBlur={() => !searchTerm && setShowSearch(false)}
            />
          )}
          <Search 
            className={`w-5 h-5 cursor-pointer ${showSearch ? 'text-[#0095f6]' : 'text-gray-500'}`} 
            onClick={() => setShowSearch(!showSearch)} 
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {filteredMessages.map(m => (
          <div key={m.id} className={`flex ${m.senderId === currentUser.uid ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[70%] p-3 rounded-3xl text-sm ${m.senderId === currentUser.uid ? 'bg-zinc-800 text-white' : 'border border-gray-800 text-white'}`}>
              {m.text}
            </div>
          </div>
        ))}
        {searchTerm && filteredMessages.length === 0 && (
          <div className="text-center text-gray-500 text-sm py-10">No messages match your search.</div>
        )}
        <div ref={scrollRef} />
      </div>
      <form onSubmit={handleSend} className="p-4">
        <div className="border border-gray-800 rounded-full px-4 py-2 flex items-center bg-zinc-900">
          <input
            type="text"
            placeholder="Message..."
            className="flex-1 outline-none text-sm bg-transparent"
            value={text}
            onChange={e => setText(e.target.value)}
          />
          <button type="submit" className={`font-semibold text-sm ml-2 ${text.trim() ? 'text-[#0095f6]' : 'text-blue-900'}`} disabled={!text.trim()}>Send</button>
        </div>
      </form>
    </div>
  );
};

// Error Boundary
interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

class ErrorBoundary extends Component<any, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let message = "Something went wrong.";
      let indexUrl = "";
      try {
        const parsed = JSON.parse(this.state.error?.message || "{}");
        if (parsed.error && parsed.error.includes("requires an index")) {
          if (parsed.error.includes("currently building")) {
            message = "The required database index is currently building. This usually takes 2-5 minutes. Please wait and then reload the page.";
          } else {
            message = "This feature requires a database index.";
          }
          const match = parsed.error.match(/https:\/\/console\.firebase\.google\.com[^\s"]+/);
          if (match) indexUrl = match[0];
        }
      } catch (e) {
        // Not a JSON error
      }
      const isBuilding = message.includes("currently building");
      return (
        <div className="flex flex-col items-center justify-center h-screen p-4 text-center bg-black text-white">
          <h1 className="text-2xl font-bold mb-4">Oops!</h1>
          <p className="text-gray-400 mb-4">{message}</p>
          {indexUrl && !isBuilding && (
            <a 
              href={indexUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-red-500 text-white px-6 py-2 rounded font-semibold mb-4 hover:bg-red-600 transition-colors"
            >
              Click here to create the required index
            </a>
          )}
          {indexUrl && isBuilding && (
            <a 
              href={indexUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-[#0095f6] font-semibold mb-4 hover:underline"
            >
              Check index status in Firebase Console
            </a>
          )}
          <button 
            onClick={() => window.location.reload()} 
            className="bg-zinc-900 text-white px-4 py-2 rounded font-semibold border border-gray-800 hover:bg-zinc-800 transition-colors"
          >
            {isBuilding ? "Try Reloading Now" : "Reload Page"}
          </button>
        </div>
      );
    }

    return (this as any).props.children;
  }
}

const PostDetailPage = ({ currentUser }: any) => {
  const { postId } = useParams();
  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!postId) return;
    const fetchPost = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'posts', postId));
        if (docSnap.exists()) {
          setPost({ id: docSnap.id, ...docSnap.data() });
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchPost();
  }, [postId]);

  if (loading) return <div className="flex justify-center mt-20">Loading post...</div>;
  if (!post) return <div className="text-center mt-20">Post not found.</div>;

  return (
    <div className="max-w-[935px] mx-auto pt-8 px-4 flex justify-center">
      <div className="w-full max-w-[470px]">
        <PostCard post={post} />
      </div>
    </div>
  );
};

const SettingsPage = ({ user }: any) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const navigate = useNavigate();

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match' });
      return;
    }
    if (newPassword.length < 6) {
      setMessage({ type: 'error', text: 'Password should be at least 6 characters' });
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      // Re-authenticate user
      const credential = EmailAuthProvider.credential(user.email!, currentPassword);
      await reauthenticateWithCredential(user, credential);
      
      // Update password
      await updatePassword(user, newPassword);
      setMessage({ type: 'success', text: 'Password updated successfully!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      console.error(error);
      setMessage({ type: 'error', text: error.message || 'Failed to update password' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[600px] mx-auto mt-8 px-4 text-white">
      <h1 className="text-2xl font-bold mb-8">Settings</h1>
      
      <div className="bg-black border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-gray-800">
          <h2 className="text-lg font-semibold mb-4">Change Password</h2>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Current Password</label>
              <input 
                type="password" 
                value={currentPassword} 
                onChange={e => setCurrentPassword(e.target.value)}
                className="w-full bg-zinc-900 border border-gray-800 rounded-lg p-2 text-sm focus:border-gray-600 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">New Password</label>
              <input 
                type="password" 
                value={newPassword} 
                onChange={e => setNewPassword(e.target.value)}
                className="w-full bg-zinc-900 border border-gray-800 rounded-lg p-2 text-sm focus:border-gray-600 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Confirm New Password</label>
              <input 
                type="password" 
                value={confirmPassword} 
                onChange={e => setConfirmPassword(e.target.value)}
                className="w-full bg-zinc-900 border border-gray-800 rounded-lg p-2 text-sm focus:border-gray-600 outline-none"
                required
              />
            </div>
            
            {message.text && (
              <p className={`text-sm ${message.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                {message.text}
              </p>
            )}

            <button 
              type="submit" 
              disabled={loading}
              className="bg-[#0095f6] text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-[#1877f2] transition-colors disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Change Password'}
            </button>
          </form>
        </div>

        <div className="p-6 border-b border-gray-800">
          <h2 className="text-lg font-semibold mb-4">Account Actions</h2>
          <div className="space-y-4">
            <button 
              onClick={() => navigate('/edit-profile')}
              className="w-full flex items-center justify-between p-3 hover:bg-zinc-900 rounded-lg transition-colors border border-gray-800"
            >
              <span className="text-sm font-medium">Edit Profile</span>
              <ChevronRight className="w-4 h-4 text-gray-500" />
            </button>
            <button 
              onClick={() => signOut(auth)}
              className="w-full flex items-center justify-between p-3 hover:bg-red-900/20 rounded-lg transition-colors border border-red-900/30 text-red-500"
            >
              <span className="text-sm font-medium">Log Out</span>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 bg-zinc-900/50">
          <p className="text-xs text-gray-500 text-center">
            83gram v1.0.0 • Built with ❤️
          </p>
        </div>
      </div>
    </div>
  );
};

const NotificationsPage = ({ currentUser }: any) => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', currentUser.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      const sorted = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
        .slice(0, 50);
      setNotifications(sorted);
      setLoading(false);
    }, (error) => {
      console.error(error);
      setLoading(false);
    });

    return unsub;
  }, [currentUser.uid]);

  const markAsRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) return <div className="flex justify-center mt-20">Loading notifications...</div>;

  return (
    <div className="max-w-[600px] mx-auto pt-8 px-4 text-white">
      <h1 className="text-2xl font-bold mb-6">Notifications</h1>
      <div className="space-y-4">
        {notifications.length === 0 ? (
          <div className="text-center py-10 text-gray-500">
            No notifications yet.
          </div>
        ) : (
          notifications.map(n => (
            <div 
              key={n.id} 
              className={`flex items-center justify-between p-4 rounded-xl transition-colors border border-gray-800 ${n.read ? 'bg-black' : 'bg-zinc-900'}`}
              onClick={() => markAsRead(n.id)}
            >
              <div className="flex items-center space-x-4">
                <Link to={`/profile/${n.senderUsername}`} className="w-12 h-12 rounded-full bg-zinc-800 overflow-hidden flex-shrink-0">
                  {n.senderProfilePic ? (
                    <img src={n.senderProfilePic} alt={n.senderUsername} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-full h-full p-2 text-gray-500" />
                  )}
                </Link>
                <div className="flex-1">
                  <p className="text-sm">
                    <Link to={`/profile/${n.senderUsername}`} className="font-bold hover:text-gray-300 transition-colors">{n.senderUsername}</Link>
                    {' '}
                    <span className="text-gray-300">
                      {n.type === 'like' && 'liked your post.'}
                      {n.type === 'comment' && 'commented on your post.'}
                      {n.type === 'follow' && 'started following you.'}
                    </span>
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {n.createdAt?.toDate ? n.createdAt.toDate().toLocaleString() : 'Just now'}
                  </p>
                </div>
              </div>
              {n.postId && (
                <Link to={`/post/${n.postId}`} className="w-12 h-12 bg-zinc-900 rounded overflow-hidden flex-shrink-0 ml-4 border border-gray-800">
                  <div className="w-full h-full flex items-center justify-center text-gray-500">
                    <PlusSquare className="w-6 h-6" />
                  </div>
                </Link>
              )}
              {n.type === 'follow' && (
                <Link to={`/profile/${n.senderUsername}`} className="bg-[#0095f6] text-white px-4 py-1.5 rounded-lg font-semibold text-sm ml-4 hover:bg-[#1877f2] transition-colors">
                  View
                </Link>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. ");
        }
      }
    };
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) return <div className="min-h-screen bg-black flex items-center justify-center text-white">Loading...</div>;

  return (
    <ErrorBoundary>
      <Router>
        {user ? (
          <Layout user={user}>
            <Routes>
              <Route path="/settings" element={<SettingsPage user={user} />} />
              <Route path="/notifications" element={<NotificationsPage currentUser={user} />} />
              <Route path="/post/:postId" element={<PostDetailPage currentUser={user} />} />
              <Route path="/" element={<Timeline />} />
              <Route path="/reels" element={<ReelsPage />} />
              <Route path="/explore" element={<SearchPage />} />
              <Route path="/upload" element={<UploadPage user={user} />} />
              <Route path="/direct/inbox" element={<MessagesPage currentUser={user} />} />
              <Route path="/direct/t/:chatId" element={<MessagesPage currentUser={user} />} />
              <Route path="/profile/:username" element={<ProfilePage currentUser={user} />} />
              <Route path="/profile" element={<ProfilePage currentUser={user} />} />
              <Route path="/edit-profile" element={<EditProfilePage user={user} />} />
            </Routes>
          </Layout>
        ) : (
          <Routes>
            <Route path="*" element={<AuthPage />} />
          </Routes>
        )}
      </Router>
    </ErrorBoundary>
  );
}
