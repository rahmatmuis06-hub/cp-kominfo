import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Briefcase, LogOut, UploadCloud, Download, CheckCircle2, X, KeyRound, ChevronLeft, ChevronRight, FolderOpen, ArrowLeft, FolderPlus, Loader2, ExternalLink, Trash2, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import toast, { Toaster } from 'react-hot-toast';

export default function CrewDashboard() {
  const navigate = useNavigate();
  const currentUser = useStore(state => state.currentUser);
  const logout = useStore(state => state.logout);
  const contents = useStore(state => state.contents);
  const updateContentStatus = useStore(state => state.updateContentStatus);
  const fetchContents = useStore(state => state.fetchContents);
  const changePassword = useStore(state => state.changePassword);
  const resetFile = useStore(state => state.resetFile);
  const listDriveFolders = useStore(state => state.listDriveFolders);
  const createDriveFolder = useStore(state => state.createDriveFolder);
  const uploadToDrive = useStore(state => state.uploadToDrive);
  const driveFolders = useStore(state => state.driveFolders);
  const driveLoading = useStore(state => state.driveLoading);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordData, setPasswordData] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [selectedFile, setSelectedFile] = useState(null);
  const [folderPath, setFolderPath] = useState([]); // Stack of { id, name }
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Dynamic Month
  const [currentDate, setCurrentDate] = useState(new Date(2026, 5));
  const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  const monthLabel = currentDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const goNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  const goPrevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));

  React.useEffect(() => {
    if (!currentUser || (currentUser.role !== 'desain' && currentUser.role !== 'fotovideo')) {
      navigate('/login');
      return;
    }
  }, [currentUser, navigate]);

  React.useEffect(() => {
    fetchContents(currentMonth);
  }, [currentMonth, fetchContents]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const openUploadModal = async (task) => {
    setSelectedTask(task);
    setUploadProgress(0);
    setSelectedFile(null);
    setFolderPath([]);
    setCurrentFolderId(null);
    setNewFolderName('');
    setIsUploading(false);
    setIsUploadOpen(true);
    // Load root folders based on user role
    await listDriveFolders(null);
  };

  const navigateToFolder = async (folder) => {
    setFolderPath(prev => [...prev, folder]);
    setCurrentFolderId(folder.id);
    await listDriveFolders(folder.id);
  };

  const navigateBack = async () => {
    const newPath = [...folderPath];
    newPath.pop();
    setFolderPath(newPath);
    const parentId = newPath.length > 0 ? newPath[newPath.length - 1].id : null;
    setCurrentFolderId(parentId);
    await listDriveFolders(parentId);
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    const parentId = currentFolderId || (currentUser.role === 'desain' ? '1loi9fCX5xK_djBjQsJPwTGDHGfZELlOZ' : '1U86cbUTleuKzP8sEBBNfqlic4UJ28i6O');
    const result = await createDriveFolder(newFolderName.trim(), parentId);
    if (result) {
      setNewFolderName('');
      await listDriveFolders(currentFolderId);
    }
  };

  const handleRealUpload = async () => {
    if (!selectedFile || !selectedTask) return;
    const folderId = currentFolderId || (currentUser.role === 'desain' ? '1loi9fCX5xK_djBjQsJPwTGDHGfZELlOZ' : '1U86cbUTleuKzP8sEBBNfqlic4UJ28i6O');
    setIsUploading(true);
    const result = await uploadToDrive(selectedTask.id, selectedFile, folderId, (progress) => {
      setUploadProgress(progress);
    });
    if (result) {
      toast.success('File berhasil diupload ke Google Drive!');
      await fetchContents(currentMonth);
      setIsUploadOpen(false);
    }
    setIsUploading(false);
  };

  if (!currentUser) return null;

  const myTasks = contents.filter(c => c.picId === currentUser.id);

  const getUrgentStatus = (taskDateStr, status) => {
    if (status === 'Completed') return null;
    const taskDate = new Date(taskDateStr);
    taskDate.setHours(0,0,0,0);
    const today = new Date();
    today.setHours(0,0,0,0);
    const diffTime = taskDate.getTime() - today.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return { label: 'Terlambat 🔥', style: 'bg-red-500/10 text-red-400 border-red-500/20' };
    } else if (diffDays === 0) {
      return { label: 'Hari Ini 🔥', style: 'bg-rose-500/20 text-rose-400 border-rose-500/30 font-bold animate-pulse' };
    } else if (diffDays === 1) {
      return { label: 'Besok ⚡', style: 'bg-amber-500/15 text-amber-400 border-amber-500/20' };
    }
    return null;
  };

  const completedCount = myTasks.filter(t => t.status === 'Completed').length;
  const pendingCount = myTasks.length - completedCount;
  const completionRate = myTasks.length > 0 ? (completedCount / myTasks.length) * 100 : 0;

  let motivationMessage = "Ayo mulai! Tugas pertamamu sedang menunggu untuk diselesaikan. Semangat! 🔥";
  if (completionRate === 100) {
    motivationMessage = "Luar biasa! Semua tugas selesai. Terus pertahankan kinerja terbaikmu! 🌟";
  } else if (completionRate >= 50) {
    motivationMessage = "Kerja bagus! Lebih dari setengah tugas selesai. Teruskan perjuanganmu! 💪";
  } else if (completionRate > 0) {
    motivationMessage = "Semangat! Mulai cicil tugasmu satu demi satu. Kamu pasti bisa! 🚀";
  }

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('Password baru tidak cocok!'); return;
    }
    const success = await changePassword(passwordData.oldPassword, passwordData.newPassword);
    if (success) {
      toast.success('Password berhasil diubah!');
      setIsPasswordModalOpen(false);
      setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#0B0E14] text-white">
      <Toaster position="top-center" />
      
      {/* Mobile Top Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-[#0B0E14]/80 backdrop-blur-md border-b border-white/10 z-40 flex items-center justify-between px-4">
        <div className="font-bold text-white flex items-center gap-2">
           <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-xs">G</div>
           GenBI UNG
        </div>
        <div className="flex gap-2">
          <button onClick={() => setIsPasswordModalOpen(true)} className="p-2 text-slate-400 hover:text-white transition-colors" title="Ganti Password">
            <KeyRound size={18} />
          </button>
          <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-red-400 transition-colors" title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* Desktop Sidebar */}
      <motion.aside 
        initial={{ x: -300 }} animate={{ x: 0 }}
        className="hidden md:flex relative w-64 glass-card m-4 flex-col z-30 bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden"
      >
        <div className="p-6">
          <div className="text-xl font-bold text-white tracking-wide flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">G</div>
            GenBI
          </div>
        </div>
        <div className="px-4 py-2 flex-1">
          <nav className="space-y-2">
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 shadow-[inset_0_0_12px_rgba(16,185,129,0.1)]">
              <Briefcase size={20} />
              <span className="font-medium">My Tasks</span>
            </button>
          </nav>
        </div>
        <div className="p-4">
          <div className="glass-card p-3 rounded-xl bg-slate-800/30 mb-4 flex items-center gap-3 border border-emerald-500/20">
            <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.nama)}&background=10B981&color=fff`} alt="Avatar" className="w-10 h-10 rounded-full" />
            <div>
              <p className="text-sm font-semibold text-white truncate max-w-[110px]">{currentUser.nama}</p>
              <p className="text-xs text-emerald-400 text-capitalize">{currentUser.role === 'desain' ? 'Tim Desain' : 'Tim Foto/Video'}</p>
            </div>
          </div>
          <button onClick={() => setIsPasswordModalOpen(true)} className="flex items-center justify-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors w-full px-2 py-2 border border-white/5 rounded-xl hover:bg-white/5 mb-2">
            <KeyRound size={16} /> <span className="text-xs font-medium">Ganti Password</span>
          </button>
          <button onClick={handleLogout} className="flex items-center justify-center gap-3 text-slate-400 hover:text-red-400 px-2 py-2 w-full transition-colors border border-white/5 rounded-xl hover:bg-white/5">
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:pl-0 pt-20 md:pt-4 pb-6 md:pb-4 overflow-y-auto w-full">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="h-full flex flex-col gap-6 max-w-7xl mx-auto">
          <header className="px-2 pt-2">
            <h1 className="text-2xl font-bold text-white">Tugas Saya</h1>
            <p className="text-slate-400 text-sm mt-1">Daftar tugas konten {monthLabel}.</p>
          </header>

          {/* Month Selector */}
          <div className="flex items-center justify-between px-2">
            <button onClick={goPrevMonth} className="p-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-slate-400 hover:text-white"><ChevronLeft size={20} /></button>
            <h2 className="text-lg font-semibold text-white capitalize">{monthLabel}</h2>
            <button onClick={goNextMonth} className="p-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-slate-400 hover:text-white"><ChevronRight size={20} /></button>
          </div>

          {/* Personal Stats & Motivation Card */}
          <div className="mx-2 p-5 bg-white/[0.02] border border-white/5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="w-full md:w-2/3">
              <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                <span>Statistik Kinerja Pribadi</span>
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                  {completionRate.toFixed(0)}% Selesai
                </span>
              </h3>
              <p className="text-sm text-slate-400 mb-4">{motivationMessage}</p>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500" style={{ width: `${completionRate}%` }} />
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4 w-full md:w-1/3 text-center">
              <div className="p-3 bg-white/[0.01] border border-white/5 rounded-xl">
                <span className="block text-slate-500 text-xs font-semibold">Tugas</span>
                <span className="block text-xl font-bold text-white mt-1">{myTasks.length}</span>
              </div>
              <div className="p-3 bg-white/[0.01] border border-white/5 rounded-xl">
                <span className="block text-slate-500 text-xs font-semibold">Selesai</span>
                <span className="block text-xl font-bold text-emerald-400 mt-1">{completedCount}</span>
              </div>
              <div className="p-3 bg-white/[0.01] border border-white/5 rounded-xl">
                <span className="block text-slate-500 text-xs font-semibold">Menunggu</span>
                <span className="block text-xl font-bold text-amber-400 mt-1">{pendingCount}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 p-2">
            {myTasks.length === 0 ? (
               <div className="col-span-full glass-card border-dashed border-2 border-slate-700/50 bg-white/[0.01] rounded-2xl flex flex-col items-center justify-center p-12 text-slate-500">
                  <CheckCircle2 size={48} className="mb-4 opacity-50" />
                  <p className="font-medium text-lg text-slate-300">Belum ada tugas</p>
                  <p className="text-sm mt-1 text-center">Kamu belum ditugaskan untuk konten apapun bulan ini.</p>
              </div>
            ) : (
              myTasks.map(task => {
                const urgent = getUrgentStatus(task.date, task.status);
                return (
                <div key={task.id} className={`glass-card p-4 md:p-5 border ${urgent ? 'border-red-500/30 bg-red-500/5 hover:border-red-500/50' : 'border-white/5 bg-white/[0.02] hover:border-emerald-500/30'} rounded-2xl transition-colors flex flex-col shadow-lg w-full`}>
                  <div className="flex flex-wrap justify-between items-start gap-2 mb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 bg-slate-800 rounded-full text-xs font-medium text-slate-300 border border-slate-700">
                        {task.date}
                      </span>
                      {urgent && (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${urgent.style}`}>
                          {urgent.label}
                        </span>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${
                      task.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    }`}>
                      {task.status === 'Completed' ? 'Selesai' : 'Menunggu'}
                    </span>
                  </div>
                  
                  <h3 className="text-lg md:text-xl font-bold text-white mb-1 line-clamp-2">{task.topic}</h3>
                  <p className="text-slate-400 text-sm mb-4 md:mb-6">Platform: <span className="text-indigo-400 font-medium px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 ml-1">{task.platform}</span></p>
                  
                  <div className="mt-auto flex flex-col gap-2">
                    {task.status === 'Completed' ? (
                      <>
                        {task.fileDriveUrl && (
                          <a href={task.fileDriveUrl} target="_blank" rel="noopener noreferrer" className="w-full py-2.5 rounded-xl bg-slate-800 text-blue-400 border border-blue-500/20 flex items-center justify-center gap-2 font-medium hover:bg-slate-700 transition-colors text-sm">
                            <ExternalLink size={16} /> Lihat File di Drive
                          </a>
                        )}
                        <button onClick={async () => { if(window.confirm('Hapus file ini dan upload ulang?')) { const ok = await resetFile(task.id, currentMonth); if(ok) toast.success('File dihapus, silakan upload ulang'); }}} className="w-full py-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 flex items-center justify-center gap-2 font-medium hover:bg-red-500/20 transition-colors text-sm">
                          <RotateCcw size={14} /> Upload Ulang
                        </button>
                      </>
                    ) : (
                      <button onClick={() => openUploadModal(task)} className="w-full py-2.5 md:py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center justify-center gap-2 font-medium transition-all text-sm md:text-base">
                        <UploadCloud size={18} /> Upload Hasil
                      </button>
                    )}
                  </div>
                </div>
              )})
            )}
          </div>
        </motion.div>
      </main>



      {/* Upload Modal with Folder Browser */}
      <AnimatePresence>
        {isUploadOpen && selectedTask && (
           <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 pb-20 sm:pb-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => !isUploading && setIsUploadOpen(false)} />
            <motion.div initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 100 }} className="relative bg-slate-900 border-t sm:border border-white/10 p-6 rounded-t-3xl sm:rounded-3xl w-full max-w-lg shadow-2xl max-h-[85vh] overflow-y-auto">
               <div className="flex justify-between items-center mb-2">
                 <h3 className="text-xl font-bold text-white">Upload File</h3>
                 <button onClick={() => !isUploading && setIsUploadOpen(false)} className="text-slate-400 hover:text-white" disabled={isUploading}><X size={24}/></button>
               </div>
               <p className="text-slate-400 text-sm mb-4 pb-3 border-b border-white/5">Topik: <span className="font-semibold text-white">{selectedTask.topic}</span></p>

               {/* Folder Browser */}
               <div className="mb-4">
                 <div className="flex items-center gap-2 mb-3">
                   <FolderOpen size={16} className="text-emerald-400" />
                   <span className="text-sm font-medium text-white">Pilih Folder Tujuan:</span>
                 </div>
                 
                 {/* Breadcrumb */}
                 <div className="flex items-center gap-1 text-xs text-slate-400 mb-3 flex-wrap">
                   <span className="text-emerald-400 font-medium cursor-pointer hover:underline" onClick={async () => { setFolderPath([]); setCurrentFolderId(null); await listDriveFolders(null); }}>
                     {currentUser.role === 'desain' ? '📁 Hasil Desain' : '📁 Hasil Video'}
                   </span>
                   {folderPath.map((f, i) => (
                     <React.Fragment key={f.id}>
                       <span>/</span>
                       <span className="text-slate-300 cursor-pointer hover:underline" onClick={async () => {
                         const newPath = folderPath.slice(0, i + 1);
                         setFolderPath(newPath);
                         setCurrentFolderId(f.id);
                         await listDriveFolders(f.id);
                       }}>{f.name}</span>
                     </React.Fragment>
                   ))}
                 </div>

                 {/* Folder List */}
                 <div className="bg-white/[0.02] border border-white/10 rounded-xl max-h-40 overflow-y-auto mb-3">
                   {folderPath.length > 0 && (
                     <button onClick={navigateBack} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-400 hover:bg-white/5 border-b border-white/5 transition-colors">
                       <ArrowLeft size={14} /> ← Kembali
                     </button>
                   )}
                   {driveLoading ? (
                     <div className="flex items-center justify-center gap-2 py-4 text-slate-400 text-sm">
                       <Loader2 size={16} className="animate-spin" /> Memuat folder...
                     </div>
                   ) : driveFolders.length === 0 ? (
                     <div className="py-4 text-center text-slate-500 text-sm">Tidak ada subfolder</div>
                   ) : (
                     driveFolders.map(folder => (
                       <button key={folder.id} onClick={() => navigateToFolder(folder)} className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-white hover:bg-emerald-500/10 transition-colors border-b border-white/5 last:border-0">
                         <FolderOpen size={16} className="text-amber-400 shrink-0" />
                         <span className="truncate text-left">{folder.name}</span>
                       </button>
                     ))
                   )}
                 </div>

                 {/* Create New Folder */}
                 <div className="flex gap-2">
                   <input type="text" placeholder="Nama folder baru..." value={newFolderName} onChange={e => setNewFolderName(e.target.value)} className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none" />
                   <button onClick={handleCreateFolder} className="px-3 py-2 bg-emerald-500/10 text-emerald-400 rounded-lg border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors" disabled={!newFolderName.trim()}>
                     <FolderPlus size={16} />
                   </button>
                 </div>
               </div>

               {/* File Input */}
               <div className="mb-4">
                 <label className="block border-2 border-dashed border-slate-600 bg-white/[0.02] hover:bg-white/[0.04] transition-colors rounded-xl p-4 text-center cursor-pointer">
                   <input type="file" className="hidden" accept={currentUser.role === 'desain' ? 'image/*' : 'video/*,image/*'} onChange={e => setSelectedFile(e.target.files[0])} disabled={isUploading} />
                   <UploadCloud size={24} className="mx-auto mb-2 text-emerald-400" />
                   {selectedFile ? (
                     <p className="text-sm text-emerald-300 font-medium">{selectedFile.name}</p>
                   ) : (
                     <p className="text-sm text-slate-400">Klik untuk pilih file</p>
                   )}
                 </label>
               </div>

               {/* Upload Progress or Button */}
               {isUploading ? (
                  <div className="mb-2">
                     <div className="flex justify-between text-sm mb-2">
                        <span className="text-emerald-400 font-medium">Upload ke Drive...</span>
                        <span className="text-white">{uploadProgress}%</span>
                     </div>
                     <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <motion.div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400" initial={{ width: 0 }} animate={{ width: `${uploadProgress}%` }} />
                     </div>
                  </div>
               ) : (
                 <button onClick={handleRealUpload} disabled={!selectedFile} className={`w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${selectedFile ? 'bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-[0_0_20px_rgba(16,185,129,0.4)]' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}`}>
                    <UploadCloud size={18} /> Upload ke Folder Ini
                 </button>
               )}
            </motion.div>
          </div>
        )}

        {/* Modal Ganti Password */}
        {isPasswordModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 pb-20 sm:pb-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsPasswordModalOpen(false)} />
            <motion.div initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 100 }} className="relative bg-slate-900 border-t sm:border border-white/10 p-6 rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl">
               <div className="flex justify-between items-center mb-6">
                 <h3 className="text-xl font-bold text-white flex items-center gap-2"><KeyRound size={20} /> Ganti Password</h3>
                 <button onClick={() => setIsPasswordModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
               </div>
               <form onSubmit={handleChangePassword} className="space-y-4">
                  <div>
                    <label className="text-sm text-slate-400 block mb-1">Password Lama</label>
                    <input type="password" value={passwordData.oldPassword} onChange={e => setPasswordData({...passwordData, oldPassword: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none" required />
                  </div>
                  <div>
                    <label className="text-sm text-slate-400 block mb-1">Password Baru (min 6 karakter)</label>
                    <input type="password" value={passwordData.newPassword} onChange={e => setPasswordData({...passwordData, newPassword: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none" required minLength={6} />
                  </div>
                  <div>
                    <label className="text-sm text-slate-400 block mb-1">Konfirmasi Password Baru</label>
                    <input type="password" value={passwordData.confirmPassword} onChange={e => setPasswordData({...passwordData, confirmPassword: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none" required minLength={6} />
                  </div>
                  <div className="pt-2">
                    <button type="submit" className="w-full px-4 py-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium">Ubah Password</button>
                  </div>
               </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
