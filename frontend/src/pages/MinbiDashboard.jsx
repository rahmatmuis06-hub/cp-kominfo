import React, { useState } from 'react';
import { 
  LayoutDashboard, MessageSquare, LogOut, Lock, Unlock,
  Plus, CheckCircle2, Clock, X, Copy, Trash2, KeyRound, ChevronLeft, ChevronRight, Download, ExternalLink,
  UploadCloud, FolderOpen, ArrowLeft, FolderPlus, Loader2, RotateCcw, Calendar, List
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import toast, { Toaster } from 'react-hot-toast';

export default function MinbiDashboard() {
  const navigate = useNavigate();
  const currentUser = useStore(state => state.currentUser);
  const logout = useStore(state => state.logout);
  const users = useStore(state => state.users);
  const contents = useStore(state => state.contents);
  const addContent = useStore(state => state.addContent);
  const deleteContent = useStore(state => state.deleteContent);
  const changePassword = useStore(state => state.changePassword);
  const fetchUsers = useStore(state => state.fetchUsers);
  const fetchContents = useStore(state => state.fetchContents);
  const fetchAssignedMinbi = useStore(state => state.fetchAssignedMinbi);
  const assignedMinbi = useStore(state => state.assignedMinbi);
  const resetFile = useStore(state => state.resetFile);
  const listDriveFolders = useStore(state => state.listDriveFolders);
  const createDriveFolder = useStore(state => state.createDriveFolder);
  const uploadToDrive = useStore(state => state.uploadToDrive);
  const driveFolders = useStore(state => state.driveFolders);
  const driveLoading = useStore(state => state.driveLoading);

  // Dynamic Month
  const [currentDate, setCurrentDate] = useState(new Date(2026, 5));
  const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  const monthLabel = currentDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const goNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  const goPrevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));

  const isLocked = !currentUser || (currentUser.role !== 'minbi') || assignedMinbi[currentMonth] !== currentUser.id;

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isWaModalOpen, setIsWaModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const [newContent, setNewContent] = useState({ date: '', topic: '', platform: 'Feeds', picId: '' });

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [viewType, setViewType] = useState('list'); // 'list' or 'calendar'
  const [passwordData, setPasswordData] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });

  // Drive Upload State
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState(null);
  const [folderPath, setFolderPath] = useState([]); // Stack of { id, name }
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  // Default base folder options for Minbi
  const minbiBaseFolders = [
    { id: '1loi9fCX5xK_djBjQsJPwTGDHGfZELlOZ', name: '📁 Hasil Desain' },
    { id: '1U86cbUTleuKzP8sEBBNfqlic4UJ28i6O', name: '📁 Hasil Video' }
  ];
  const [selectedBaseFolder, setSelectedBaseFolder] = useState(minbiBaseFolders[0]);

  React.useEffect(() => {
    if (!currentUser || currentUser.role !== 'minbi') {
      navigate('/login');
      return;
    }
    fetchUsers();
  }, [currentUser, navigate, fetchUsers]);

  React.useEffect(() => {
    fetchContents(currentMonth);
    fetchAssignedMinbi(currentMonth);
  }, [currentMonth, fetchContents, fetchAssignedMinbi]);

  // Folder Upload Functions
  const openUploadModal = async (task) => {
    setSelectedTask(task);
    setUploadProgress(0);
    setSelectedFile(null);
    setFolderPath([]);
    setCurrentFolderId(null);
    setNewFolderName('');
    setIsUploading(false);
    setIsUploadOpen(true);
    await listDriveFolders(selectedBaseFolder.id);
  };

  const getDaysInMonthGrid = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth(); // 0-indexed
    const firstDay = new Date(year, month, 1);
    let startDayOfWeek = firstDay.getDay(); 
    const totalDays = new Date(year, month + 1, 0).getDate();
    const prevMonthTotalDays = new Date(year, month, 0).getDate();
    const grid = [];
    
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      grid.push({
        day: prevMonthTotalDays - i,
        isCurrentMonth: false,
        dateString: `${year}-${String(month).padStart(2, '0')}-${String(prevMonthTotalDays - i).padStart(2, '0')}`
      });
    }
    
    for (let i = 1; i <= totalDays; i++) {
      grid.push({
        day: i,
        isCurrentMonth: true,
        dateString: `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`
      });
    }
    
    const totalCells = grid.length > 35 ? 42 : 35;
    const remaining = totalCells - grid.length;
    for (let i = 1; i <= remaining; i++) {
      grid.push({
        day: i,
        isCurrentMonth: false,
        dateString: `${year}-${String(month + 2).padStart(2, '0')}-${String(i).padStart(2, '0')}`
      });
    }
    
    return grid;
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
    const parentId = newPath.length > 0 ? newPath[newPath.length - 1].id : selectedBaseFolder.id;
    setCurrentFolderId(newPath.length > 0 ? parentId : null);
    await listDriveFolders(parentId);
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    const parentId = currentFolderId || selectedBaseFolder.id;
    const result = await createDriveFolder(newFolderName.trim(), parentId);
    if (result) {
      setNewFolderName('');
      await listDriveFolders(parentId);
    }
  };

  const handleRealUpload = async () => {
    if (!selectedFile || !selectedTask) return;
    const folderId = currentFolderId || selectedBaseFolder.id;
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

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleAddContent = async (e) => {
    e.preventDefault();
    if (!newContent.date || !newContent.topic || !newContent.picId) {
      toast.error('Lengkapi semua data!'); return;
    }
    try {
      await addContent({ ...newContent, picId: parseInt(newContent.picId), monthYear: currentMonth });
      toast.success('Rencana konten ditambahkan!');
      setIsAddModalOpen(false);
      setNewContent({ date: '', topic: '', platform: 'Feeds', picId: '' });
    } catch (err) {
      // Error handled in store
    }
  };

  const handleAddAndContinue = async (e) => {
    e.preventDefault();
    if (!newContent.date || !newContent.topic || !newContent.picId) {
      toast.error('Lengkapi semua data!'); return;
    }
    try {
      await addContent({ ...newContent, picId: parseInt(newContent.picId), monthYear: currentMonth });
      toast.success('Rencana konten ditambahkan!');
      // Only clear the topic, keep the rest for fast batch adding
      setNewContent({ ...newContent, topic: '' });
      // Optionally focus the topic input here if possible, but React re-render will keep it active if we set autoFocus later
    } catch (err) {
      // Error handled in store
    }
  };

  const handleDeleteContent = async (id) => {
    if (window.confirm('Yakin ingin menghapus jadwal ini?')) {
      await deleteContent(id, currentMonth);
      toast.success('Jadwal dihapus!');
    }
  };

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

  const currentMonthContents = contents.filter(c => c.monthYear === currentMonth);
  const completed = currentMonthContents.filter(c => c.status === 'Completed').length;

  const filteredContents = currentMonthContents.filter(task => {
    const matchesSearch = task.topic.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPlatform = filterPlatform === 'All' || task.platform === filterPlatform;
    const matchesStatus = filterStatus === 'All' || 
      (filterStatus === 'Completed' ? task.status === 'Completed' : task.status !== 'Completed');
    return matchesSearch && matchesPlatform && matchesStatus;
  });

  const getWaSummaryText = () => {
    let text = `📋 *REKAP TUGAS KONTEN KOMINFO GenBI UNG*\n📅 Bulan: Juni 2026\n\n`;
    currentMonthContents.forEach((c, idx) => {
      const pic = users.find(u => u.id === c.picId);
      const icon = c.status === 'Completed' ? '✅' : '⏳';
      const day = c.date.split('-')[2];
      text += `${idx + 1}️⃣ ${day} Juni — ${c.platform} Instagram\n`;
      text += `📌 Topik: ${c.topic}\n`;
      text += `👤 PIC: ${pic ? pic.nama : 'Unknown'}\n`;
      text += `📊 Status: ${icon} ${c.status}\n\n`;
    });
    return text;
  };

  const copyWaText = () => {
    navigator.clipboard.writeText(getWaSummaryText());
    toast.success('Teks WA berhasil disalin!');
    setIsWaModalOpen(false);
  };

  if (!currentUser) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-[#0B0E14] text-white">
      <Toaster position="top-center" />
      
      {/* Mobile Top Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-[#0B0E14]/80 backdrop-blur-md border-b border-white/10 z-40 flex items-center justify-between px-4">
        <div className="font-bold text-white flex items-center gap-2">
           <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-blue-500 to-cyan-400 flex items-center justify-center text-xs">G</div>
           GenBI UNG
        </div>
        <div className="flex gap-2">
          <button onClick={() => setIsWaModalOpen(true)} className="p-2 text-slate-400 hover:text-white transition-colors" title="Generate WA">
            <MessageSquare size={18} />
          </button>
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
        className="hidden md:flex relative w-72 glass-card m-4 flex-col z-30 bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-blue-600/20 to-transparent pointer-events-none" />
        <div className="p-6 pb-2">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 to-cyan-400 flex items-center justify-center font-bold text-lg shadow-lg">G</div>
            <div>
              <h2 className="font-bold text-white tracking-wide">GenBI UNG</h2>
              <p className="text-xs text-slate-400">Content Planning</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 flex-1">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Menu</div>
          <nav className="space-y-2">
            <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'dashboard' ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-[inset_0_0_12px_rgba(59,130,246,0.1)]' : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}>
              <LayoutDashboard size={20} /> <span className="font-medium">Dashboard</span>
            </button>
            <button onClick={() => setActiveTab('schedule')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'schedule' ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-[inset_0_0_12px_rgba(59,130,246,0.1)]' : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}>
              <Calendar size={20} /> <span className="font-medium">Jadwal Konten</span>
            </button>
            <button onClick={() => setIsWaModalOpen(true)} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-slate-400 hover:text-white hover:bg-white/5">
              <MessageSquare size={20} /> <span className="font-medium">Generate WA</span>
            </button>
          </nav>
        </div>

        <div className="p-6">
          <div className="glass-card p-4 rounded-xl bg-slate-800/30 mb-4 border border-slate-700/50">
            <div className="flex items-center gap-3">
              <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.nama)}&background=0D8ABC&color=fff`} alt="Avatar" className="w-10 h-10 rounded-full" />
              <div>
                <p className="text-sm font-semibold text-white truncate max-w-[120px]">{currentUser.nama}</p>
                <p className="text-xs text-blue-400">Admin Minbi</p>
              </div>
            </div>
          </div>
          <button onClick={() => setIsPasswordModalOpen(true)} className="flex items-center justify-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors w-full px-2 py-2 border border-white/5 rounded-xl hover:bg-white/5 mb-2">
            <KeyRound size={16} /> <span className="text-xs font-medium">Ganti Password</span>
          </button>
          <button onClick={handleLogout} className="flex items-center justify-center gap-3 text-slate-400 hover:text-red-400 transition-colors w-full px-2 py-2 border border-white/5 rounded-xl hover:bg-white/5">
            <LogOut size={20} /> <span className="font-medium">Logout</span>
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:pl-0 pt-20 md:pt-4 pb-24 md:pb-4 overflow-y-auto w-full">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="min-h-full flex flex-col gap-5 max-w-7xl mx-auto pb-12">
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center px-2 gap-2">
            <div>
              <h1 className="text-2xl font-bold text-white">
                {activeTab === 'dashboard' ? 'Dashboard Minbi' : 'Jadwal Konten'}
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                {activeTab === 'dashboard' ? `Selamat datang kembali, ${currentUser.nama}!` : `Kelola publikasi ${monthLabel}.`}
              </p>
            </div>
          </header>

          {/* Month Selector */}
          <div className="flex items-center justify-between px-2">
            <button onClick={goPrevMonth} className="p-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-slate-400 hover:text-white"><ChevronLeft size={20} /></button>
            <h2 className="text-lg font-semibold text-white capitalize">{monthLabel}</h2>
            <button onClick={goNextMonth} className="p-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-slate-400 hover:text-white"><ChevronRight size={20} /></button>
          </div>

          {/* Smart Lock Warning Banner */}
          {isLocked ? (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass-card bg-amber-500/10 border border-amber-500/20 p-4 flex items-center rounded-2xl gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
                 <Lock className="text-amber-400" size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-amber-200 text-sm md:text-base">Read-Only (Terkunci)</h3>
                <p className="text-xs md:text-sm text-amber-400/80">Anda tidak ditugaskan untuk bulan ini.</p>
              </div>
            </motion.div>
          ) : (
             <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass-card bg-emerald-500/10 border border-emerald-500/20 p-4 flex items-center rounded-2xl gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                 <Unlock className="text-emerald-400" size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-emerald-200 text-sm md:text-base">Timeline Terbuka</h3>
                <p className="text-xs md:text-sm text-emerald-400/80">Anda memiliki akses edit bulan ini.</p>
              </div>
            </motion.div>
          )}

          {activeTab === 'dashboard' && (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-3 gap-3 md:gap-4">
                <StatCard title="Konten" value={currentMonthContents.length} subtitle={monthLabel} gradient="from-blue-600/20 to-blue-400/5" border="border-blue-500/20" />
                <StatCard title="Selesai" value={completed} subtitle="Di-upload" gradient="from-emerald-600/20 to-emerald-400/5" border="border-emerald-500/20" />
                <StatCard title="Belum" value={currentMonthContents.length - completed} subtitle="Diproses" gradient="from-amber-600/20 to-amber-400/5" border="border-amber-500/20" />
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Tugas Saya Bulan Ini */}
                <div className="glass-card bg-white/[0.02] border border-white/5 rounded-2xl p-5 flex flex-col">
                  <h3 className="text-lg font-bold text-white mb-4">Tugas Saya Bulan Ini</h3>
                  {contents.filter(c => c.picId === currentUser.id && c.date.startsWith(currentMonth)).length === 0 ? (
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-sm text-slate-400">Tidak ada tugas yang ditugaskan kepada Anda bulan ini.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                      {contents.filter(c => c.picId === currentUser.id && c.date.startsWith(currentMonth)).map(task => {
                        const day = task.date.split('-')[2];
                        
                        // Calculate days left
                        const today = new Date(); today.setHours(0,0,0,0);
                        const target = new Date(task.date); target.setHours(0,0,0,0);
                        const diffDays = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
                        const isUrgent = diffDays <= 1 && task.status === 'Not Started';

                        return (
                          <div key={task.id} className={`flex justify-between items-center p-3 rounded-xl transition-all border ${isUrgent ? 'bg-red-500/10 border-red-500/30' : 'bg-white/[0.01] hover:bg-white/[0.02] border-white/5'}`}>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className={`text-xs font-bold ${isUrgent ? 'text-red-400' : 'text-slate-500'}`}>
                                  {day} {monthLabel.split(' ')[0]}
                                </p>
                                {isUrgent && <span title="Mendesak!" className="text-xs">🔥</span>}
                              </div>
                              <p className="text-sm font-semibold text-white mt-0.5 line-clamp-1">{task.topic}</p>
                              <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                                {task.platform}
                              </span>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                              task.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                              isUrgent ? 'bg-red-500/20 text-red-300 border-red-500/30' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            }`}>
                              {task.status === 'Completed' ? 'Selesai' : (isUrgent && diffDays < 0 ? 'Terlambat' : 'Menunggu')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Upcoming Deadlines Widget */}
                <div className="glass-card bg-white/[0.02] border border-white/5 rounded-2xl p-5 flex flex-col">
                  <h3 className="text-lg font-bold text-white mb-4">Deadline Terdekat Tim</h3>
                  {contents.filter(c => c.status === 'Not Started').length === 0 ? (
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-sm text-slate-400">Semua jadwal telah selesai atau belum ada jadwal menunggu.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                      {contents
                        .filter(c => c.status === 'Not Started')
                        .sort((a, b) => new Date(a.date) - new Date(b.date))
                        .slice(0, 5)
                        .map(task => {
                        const day = task.date.split('-')[2];
                        const picUser = users.find(u => u.id === task.picId);
                        
                        // Calculate days left
                        const today = new Date(); today.setHours(0,0,0,0);
                        const target = new Date(task.date); target.setHours(0,0,0,0);
                        const diffDays = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
                        const isUrgent = diffDays <= 1;

                        return (
                          <div key={task.id} className={`flex justify-between items-center p-3 rounded-xl transition-all border ${isUrgent ? 'bg-red-500/10 border-red-500/30' : 'bg-white/[0.01] hover:bg-white/[0.02] border-white/5'}`}>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className={`text-xs font-bold ${isUrgent ? 'text-red-400' : 'text-slate-500'}`}>
                                  {day} {monthLabel.split(' ')[0]}
                                </p>
                                {isUrgent && <span title="Mendesak!" className="text-xs">🔥</span>}
                              </div>
                              <p className="text-sm font-semibold text-white mt-0.5 line-clamp-1">{task.topic}</p>
                              <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                                {task.platform}
                              </span>
                            </div>
                            <div className="flex flex-col items-end gap-2 shrink-0">
                               <div className="flex items-center gap-1.5">
                                 <span className="text-[10px] text-slate-400">{picUser ? picUser.nama.split(' ')[0] : 'PIC'}</span>
                                 <div className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center text-[9px] font-bold text-white">
                                    {picUser ? picUser.nama.charAt(0) : '?'}
                                 </div>
                               </div>
                               <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${isUrgent ? 'bg-red-500/20 text-red-300 border-red-500/30' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
                                 {isUrgent && diffDays < 0 ? 'Terlambat' : 'Menunggu'}
                               </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'schedule' && (
            <div className="glass-card flex flex-col bg-white/[0.02] border border-white/5 rounded-2xl w-full">
              <div className="p-4 md:p-5 border-b border-white/5 flex justify-between items-center gap-4">
                <h2 className="font-semibold text-sm md:text-lg">Daftar Tayang</h2>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setIsCalendarModalOpen(true)}
                    className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl font-medium transition-all text-sm bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20"
                    title="Lihat Kalender"
                  >
                    <Calendar size={16} /> <span>Lihat Kalender</span>
                  </button>
                  <button 
                    onClick={() => !isLocked && setIsAddModalOpen(true)}
                    className={`flex items-center justify-center gap-2 px-3 md:px-4 py-2 rounded-xl font-medium transition-all text-sm ${
                      isLocked ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700' : 'bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]'
                    }`}
                    disabled={isLocked}
                  >
                    <Plus size={16} /> <span className="hidden sm:inline">Tambah</span>
                  </button>
                </div>
              </div>

              {/* Search & Filter Bar */}
              <div className="p-4 border-b border-white/5 bg-white/[0.01] flex flex-col lg:flex-row gap-3">
                <div className="flex-1 relative">
                  <input 
                    type="text" 
                    placeholder="Cari topik konten..." 
                    value={searchTerm} 
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <select 
                    value={filterPlatform} 
                    onChange={(e) => setFilterPlatform(e.target.value)}
                    className="bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors cursor-pointer"
                  >
                    <option value="All">Semua Platform</option>
                    <option value="Feeds">Feeds</option>
                    <option value="Reels">Reels</option>
                    <option value="Story">Story</option>
                    <option value="TikTok">TikTok</option>
                  </select>
                  <select 
                    value={filterStatus} 
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors cursor-pointer"
                  >
                    <option value="All">Semua Status</option>
                    <option value="Completed">Selesai</option>
                    <option value="Not Started">Menunggu</option>
                  </select>
                </div>
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto w-full">
                <table className="w-full text-left border-collapse min-w-[500px]">
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-slate-400 border-b border-white/5 bg-white/[0.02]">
                      <th className="p-3 md:p-4 font-semibold">Tgl / Topik</th>
                      <th className="p-3 md:p-4 font-semibold">Platform</th>
                      <th className="p-3 md:p-4 font-semibold">PIC</th>
                      <th className="p-3 md:p-4 font-semibold">Status</th>
                      <th className="p-3 md:p-4 font-semibold text-center">File</th>
                      {!isLocked && <th className="p-3 md:p-4 font-semibold text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredContents.map((task) => {
                      const picUser = users.find(u => u.id === task.picId);
                      const day = task.date.split('-')[2];
                      return (
                      <tr key={task.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="p-3 md:p-4">
                           <div className="text-xs text-slate-400">{day} Jun</div>
                           <div className="font-medium text-white text-sm md:text-base line-clamp-1">{task.topic}</div>
                        </td>
                        <td className="p-3 md:p-4">
                          <span className="px-2 py-1 rounded text-[10px] sm:text-xs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                            {task.platform}
                          </span>
                        </td>
                        <td className="p-3 md:p-4 text-slate-300 flex items-center gap-2 text-sm whitespace-nowrap">
                           <div className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center text-[10px] font-bold shrink-0">
                              {picUser ? picUser.nama.charAt(0) : '?'}
                           </div>
                          <span className="hidden sm:inline">{picUser ? picUser.nama : 'Unknown'}</span>
                        </td>
                        <td className="p-3 md:p-4 whitespace-nowrap">
                          {task.status === 'Completed' ? (
                            <div className="flex items-center gap-1 text-emerald-400 text-xs sm:text-sm font-medium"><CheckCircle2 size={14} /> Selesai</div>
                          ) : (
                             <div className="flex items-center gap-1 text-amber-400 text-xs sm:text-sm font-medium"><Clock size={14} /> Menunggu</div>
                          )}
                        </td>
                        <td className="p-3 md:p-4 text-center">
                          {task.status === 'Completed' && task.fileDriveUrl ? (
                            <div className="flex items-center justify-center gap-2">
                              <a href={task.fileDriveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors border border-blue-500/20 text-xs font-medium">
                                <Download size={13} /> Unduh
                              </a>
                            </div>
                          ) : task.status === 'Completed' ? (
                            <span className="text-xs text-slate-500">Belum ada file</span>
                          ) : task.picId === currentUser.id && !isLocked ? (
                            <button onClick={() => openUploadModal(task)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg transition-colors border border-emerald-500/20 text-xs font-medium">
                              <UploadCloud size={13} /> Upload
                            </button>
                          ) : (
                            <span className="text-xs text-slate-600">—</span>
                          )}
                        </td>
                        {!isLocked && (
                          <td className="p-3 md:p-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {task.status === 'Completed' && task.picId === currentUser.id && (
                                <button onClick={async () => { if(window.confirm('Hapus file ini dan upload ulang?')) { const ok = await resetFile(task.id, currentMonth); if(ok) toast.success('File dihapus, silakan upload ulang'); }}} className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/20" title="Upload Ulang">
                                  <RotateCcw size={14} />
                                </button>
                              )}
                              <button onClick={() => handleDeleteContent(task.id)} className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/20" title="Hapus Jadwal">
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    )})}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List View */}
              <div className="block md:hidden p-4 space-y-4">
                {filteredContents.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-sm">Tidak ada jadwal konten</div>
                ) : (
                  filteredContents.map((task) => {
                    const picUser = users.find(u => u.id === task.picId);
                    const day = task.date.split('-')[2];

                    // Calculate days left
                    const today = new Date(); today.setHours(0,0,0,0);
                    const target = new Date(task.date); target.setHours(0,0,0,0);
                    const diffDays = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
                    const isUrgent = diffDays <= 1 && task.status === 'Not Started';

                    return (
                      <div key={task.id} className={`p-4 rounded-2xl flex flex-col gap-3 transition-colors border ${isUrgent ? 'bg-red-500/5 border-red-500/30' : 'bg-white/[0.02] border-white/5'}`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`text-xs font-medium ${isUrgent ? 'text-red-400 font-bold' : 'text-slate-400'}`}>
                                {day} {monthLabel.split(' ')[0]}
                              </span>
                              {isUrgent && <span title="Mendesak!" className="text-xs">🔥</span>}
                            </div>
                            <h4 className="font-bold text-white text-base mt-0.5">{task.topic}</h4>
                          </div>
                          <span className="px-2 py-1 rounded text-[10px] font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                            {task.platform}
                          </span>
                        </div>

                        <div className="flex items-center justify-between border-t border-white/5 pt-3">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center text-[10px] font-bold text-white">
                              {picUser ? picUser.nama.charAt(0) : '?'}
                            </div>
                            <span className="text-xs text-slate-300">{picUser ? picUser.nama : 'Unknown'}</span>
                          </div>
                          
                          <div>
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              task.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                              isUrgent ? 'bg-red-500/20 text-red-300 border-red-500/30' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            }`}>
                              {task.status === 'Completed' ? 'Selesai' : (isUrgent && diffDays < 0 ? 'Terlambat' : 'Menunggu')}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 mt-1">
                          {task.status === 'Completed' && task.fileDriveUrl ? (
                            <a href={task.fileDriveUrl} target="_blank" rel="noopener noreferrer" className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-colors">
                              <Download size={14} /> Unduh File
                            </a>
                          ) : task.status === 'Completed' ? (
                            <span className="flex-1 text-center py-2 bg-slate-800 text-slate-500 rounded-xl text-xs">Belum ada file</span>
                          ) : task.picId === currentUser.id && !isLocked ? (
                            <button onClick={() => openUploadModal(task)} className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-colors">
                              <UploadCloud size={14} /> Upload Hasil
                            </button>
                          ) : null}

                          <div className="flex gap-2 shrink-0">
                            {task.status === 'Completed' && task.picId === currentUser.id && (
                              <button onClick={async () => { if(window.confirm('Hapus file ini dan upload ulang?')) { const ok = await resetFile(task.id, currentMonth); if(ok) toast.success('File dihapus, silakan upload ulang'); }}} className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl border border-red-500/20 transition-colors" title="Upload Ulang">
                                <RotateCcw size={14} />
                              </button>
                            )}
                            {!isLocked && (
                              <button onClick={() => handleDeleteContent(task.id)} className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl border border-red-500/20 transition-colors" title="Hapus Jadwal">
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </motion.div>
      </main>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-20 bg-[#0B0E14]/90 backdrop-blur-xl border-t border-white/10 z-50 flex items-center justify-around px-4 pb-2">
        <button onClick={() => setActiveTab('dashboard')} className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${activeTab === 'dashboard' ? 'text-blue-400' : 'text-slate-500'}`}>
          <LayoutDashboard size={24} className={activeTab === 'dashboard' ? 'drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]' : ''} />
          <span className="text-[10px] font-medium">Dashboard</span>
        </button>
        <button onClick={() => setActiveTab('schedule')} className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${activeTab === 'schedule' ? 'text-blue-400' : 'text-slate-500'}`}>
          <Calendar size={24} className={activeTab === 'schedule' ? 'drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]' : ''} />
          <span className="text-[10px] font-medium">Jadwal</span>
        </button>
      </div>

      {/* Modal Add Content */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 pb-20 sm:pb-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsAddModalOpen(false)} />
            <motion.div initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 100 }} className="relative bg-slate-900 border-t sm:border border-white/10 p-6 rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl">
               <div className="flex justify-between items-center mb-6">
                 <h3 className="text-xl font-bold text-white">Tambah Jadwal</h3>
                 <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
               </div>
               <form onSubmit={handleAddContent} className="space-y-4">
                  <div>
                    <label className="text-sm text-slate-400 block mb-1">Tanggal (Juni 2026)</label>
                    <input type="date" min="2026-06-01" max="2026-06-30" value={newContent.date} onChange={e => setNewContent({...newContent, date: e.target.value})} className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none [color-scheme:dark]" required />
                  </div>
                  <div>
                    <label className="text-sm text-slate-400 block mb-1">Topik Konten</label>
                    <input type="text" placeholder="Cth: Hari Lahir Pancasila" value={newContent.topic} onChange={e => setNewContent({...newContent, topic: e.target.value})} className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none" required />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-slate-400 block mb-1">Platform</label>
                      <select value={newContent.platform} onChange={e => setNewContent({...newContent, platform: e.target.value})} className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none">
                        <option value="Feeds">Feeds</option>
                        <option value="Reels">Reels</option>
                        <option value="Story">Story</option>
                        <option value="TikTok">TikTok</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm text-slate-400 block mb-1">PIC Kreatif</label>
                      <select value={newContent.picId} onChange={e => setNewContent({...newContent, picId: e.target.value})} className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none" required>
                        <option value="" disabled>Pilih PIC</option>
                        {users.filter(u => u.role === 'desain' || u.role === 'fotovideo' || u.role === 'minbi').map(u => (
                           <option key={u.id} value={u.id}>{u.nama}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="pt-2 flex flex-col gap-3">
                    <button type="button" onClick={handleAddAndContinue} className="w-full px-4 py-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium shadow-[0_0_15px_rgba(37,99,235,0.4)] transition-all">
                      Simpan & Tambah Lagi
                    </button>
                    <button type="submit" className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-300 hover:text-white font-medium transition-all">
                      Simpan & Tutup
                    </button>
                  </div>
               </form>
            </motion.div>
          </div>
        )}

        {/* Modal WA Summary */}
        {isWaModalOpen && (
           <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 pb-20 sm:pb-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsWaModalOpen(false)} />
            <motion.div initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 100 }} className="relative bg-slate-900 border-t sm:border border-white/10 p-6 rounded-t-3xl sm:rounded-2xl w-full max-w-2xl shadow-2xl">
               <div className="flex justify-between items-center mb-6">
                 <h3 className="text-xl font-bold text-white flex items-center gap-2">📋 Rekap WA</h3>
                 <button onClick={() => setIsWaModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
               </div>
               
               <div className="bg-[#0B0E14] border border-white/5 rounded-xl p-4 mb-6 font-mono text-xs sm:text-sm text-green-400 overflow-y-auto max-h-[50vh] sm:max-h-96 whitespace-pre-wrap select-all">
                  {getWaSummaryText()}
               </div>

               <div className="flex flex-col gap-3">
                  <button onClick={copyWaText} className="w-full px-4 py-4 rounded-xl bg-green-600 hover:bg-green-500 text-white font-medium flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(22,163,74,0.4)] transition-all">
                     <Copy size={18} /> Copy ke Clipboard
                  </button>
               </div>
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
        {/* Upload Modal (For Minbi Tasks) */}
        {isUploadOpen && selectedTask && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !isUploading && setIsUploadOpen(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative bg-[#1a1f2e] border border-white/10 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              
              <div className="p-5 border-b border-white/5 flex justify-between items-center bg-[#1e2435]">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <UploadCloud size={20} className="text-emerald-400" /> Upload Hasil: {selectedTask.topic}
                </h3>
                <button onClick={() => !isUploading && setIsUploadOpen(false)} disabled={isUploading} className="text-slate-400 hover:text-white transition-colors"><X size={20}/></button>
              </div>

              {/* Base Folder Selector */}
              {folderPath.length === 0 && (
                <div className="p-4 border-b border-white/5 bg-[#161b26] flex gap-2">
                  {minbiBaseFolders.map(folder => (
                    <button 
                      key={folder.id}
                      onClick={() => { setSelectedBaseFolder(folder); listDriveFolders(folder.id); }}
                      className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors border ${selectedBaseFolder.id === folder.id ? 'bg-blue-600/20 border-blue-500/30 text-blue-400' : 'bg-slate-800 border-white/5 text-slate-400 hover:bg-slate-700'}`}
                    >
                      {folder.name}
                    </button>
                  ))}
                </div>
              )}

              {/* Breadcrumb Navigation */}
              <div className="flex items-center gap-2 px-5 py-3 bg-[#161b26] border-b border-white/5 overflow-x-auto whitespace-nowrap">
                {folderPath.length > 0 && (
                  <button onClick={navigateBack} className="p-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 mr-2 shrink-0"><ArrowLeft size={16} /></button>
                )}
                <span className="text-sm font-medium text-slate-400 shrink-0">{selectedBaseFolder.name.replace('📁 ', '')}</span>
                {folderPath.map((f, i) => (
                  <React.Fragment key={f.id}>
                    <span className="text-slate-600 shrink-0">/</span>
                    <span className={`text-sm font-medium shrink-0 ${i === folderPath.length - 1 ? 'text-blue-400' : 'text-slate-400'}`}>{f.name}</span>
                  </React.Fragment>
                ))}
              </div>

              {/* Folder Browser */}
              <div className="flex-1 overflow-y-auto p-3 min-h-[200px] bg-[#1a1f2e]">
                {driveLoading ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-3">
                    <Loader2 size={28} className="animate-spin text-blue-400" />
                    <span className="text-sm font-medium">Memuat folder...</span>
                  </div>
                ) : driveFolders.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-2">
                    <FolderOpen size={36} className="opacity-40 mb-2" />
                    <span className="text-sm">Folder ini kosong</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
                    {driveFolders.map(folder => (
                      <button key={folder.id} onClick={() => navigateToFolder(folder)} className="flex flex-col items-center gap-2 p-3 sm:p-4 rounded-xl bg-slate-800/50 hover:bg-slate-700/80 border border-white/5 hover:border-blue-500/30 transition-all text-center group">
                        <FolderOpen size={32} className="text-blue-400 group-hover:scale-110 transition-transform duration-300" />
                        <span className="text-xs sm:text-sm font-medium text-slate-300 group-hover:text-white line-clamp-2 w-full">{folder.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Create Folder / Upload UI */}
              <div className="p-5 border-t border-white/5 bg-[#1e2435]">
                <div className="flex flex-col sm:flex-row gap-3 mb-5">
                  <input type="text" value={newFolderName} onChange={e => setNewFolderName(e.target.value)} placeholder="Nama folder baru..." className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:border-blue-500 focus:outline-none" onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()} />
                  <button onClick={handleCreateFolder} className="px-4 py-2 rounded-xl bg-slate-800 text-blue-400 border border-blue-500/20 hover:bg-slate-700 flex items-center justify-center gap-2 text-sm font-medium whitespace-nowrap transition-colors">
                    <FolderPlus size={16} /> Buat Folder
                  </button>
                </div>
                
                <div className="bg-[#1a1f2e] border border-white/10 rounded-xl p-4">
                  <p className="text-xs text-slate-400 mb-2 font-medium">Pilih File untuk Diupload:</p>
                  <input type="file" onChange={e => setSelectedFile(e.target.files[0])} className="w-full text-sm text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-500/10 file:text-blue-400 hover:file:bg-blue-500/20" />
                </div>
                
                {isUploading && uploadProgress > 0 && (
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-slate-400 mb-1 font-medium">
                      <span>Mengupload ke Drive...</span>
                      <span>{Math.round(uploadProgress)}%</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div className="bg-gradient-to-r from-blue-500 to-cyan-400 h-2 rounded-full transition-all duration-300 ease-out" style={{ width: `${uploadProgress}%` }}></div>
                    </div>
                  </div>
                )}

                <div className="mt-5 flex justify-end gap-3">
                  <button onClick={() => setIsUploadOpen(false)} disabled={isUploading} className="px-5 py-2.5 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 text-sm transition-colors">Batal</button>
                  <button onClick={handleRealUpload} disabled={!selectedFile || isUploading} className={`px-5 py-2.5 rounded-xl flex items-center gap-2 font-medium text-sm transition-all ${selectedFile && !isUploading ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg hover:from-blue-500 hover:to-cyan-400' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}`}>
                    {isUploading ? <Loader2 size={16} className="animate-spin" /> : <UploadCloud size={16} />} 
                    {isUploading ? 'Mengupload...' : 'Mulai Upload'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
        {/* Modal Kalender Pop-up */}
        {isCalendarModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 pb-20 sm:pb-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsCalendarModalOpen(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-slate-900 border border-white/10 p-4 sm:p-6 rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] z-50">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                    <Calendar size={20} className="text-blue-400" /> Kalender Publikasi — {monthLabel}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">Geser secara horizontal jika menggunakan layar ponsel ↔</p>
                </div>
                <button onClick={() => setIsCalendarModalOpen(false)} className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"><X size={20}/></button>
              </div>

              {/* Month Navigation inside modal */}
              <div className="flex items-center justify-between px-2 mb-4 bg-white/[0.02] border border-white/5 rounded-xl py-2">
                <button onClick={goPrevMonth} className="p-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-slate-400 hover:text-white"><ChevronLeft size={16} /></button>
                <h2 className="text-sm font-semibold text-white capitalize">{monthLabel}</h2>
                <button onClick={goNextMonth} className="p-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-slate-400 hover:text-white"><ChevronRight size={16} /></button>
              </div>

              {/* Calendar Grid Container with scrollable wrapper */}
              <div className="overflow-x-auto overflow-y-auto flex-1 w-full rounded-xl border border-white/5 bg-slate-950/20">
                <div className="min-w-[700px] p-4">
                  {/* Days of week header */}
                  <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <div>Min</div>
                    <div>Sen</div>
                    <div>Sel</div>
                    <div>Rab</div>
                    <div>Kam</div>
                    <div>Jum</div>
                    <div>Sab</div>
                  </div>
                  
                  {/* Calendar cells */}
                  <div className="grid grid-cols-7 gap-2">
                    {getDaysInMonthGrid().map((cell, idx) => {
                      const cellContents = contents.filter(c => c.date === cell.dateString);
                      return (
                        <div 
                          key={idx} 
                          className={`min-h-[90px] p-2 rounded-xl border flex flex-col justify-between transition-all ${
                            cell.isCurrentMonth 
                              ? 'bg-slate-900/50 border-white/5 hover:border-blue-500/30' 
                              : 'bg-slate-950/20 border-white/5 opacity-40 pointer-events-none'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <span className={`text-xs font-bold ${cell.isCurrentMonth ? 'text-slate-300' : 'text-slate-600'}`}>
                              {cell.day}
                            </span>
                            {cellContents.length > 0 && (
                              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                            )}
                          </div>
                          <div className="mt-2 flex-1 space-y-1 overflow-hidden">
                            {cellContents.slice(0, 2).map(task => (
                              <div 
                                key={task.id} 
                                className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-blue-500/10 text-blue-300 border border-blue-500/20 truncate"
                                title={task.topic}
                              >
                                [{task.platform}] {task.topic}
                              </div>
                            ))}
                            {cellContents.length > 2 && (
                              <div className="text-[8px] text-slate-500 font-semibold pl-1">
                                +{cellContents.length - 2} lainnya
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({ title, value, subtitle, gradient, border }) {
  return (
    <div className={`glass-card p-3 md:p-5 border ${border} relative overflow-hidden group bg-white/[0.02] rounded-2xl w-full`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-50 group-hover:opacity-100 transition-opacity`} />
      <div className="relative z-10 flex flex-col h-full justify-between">
        <h3 className="text-slate-400 text-[10px] md:text-sm font-medium">{title}</h3>
        <div className="text-xl md:text-3xl font-bold text-white mt-1 mb-1">{value}</div>
        <p className="text-[9px] md:text-xs text-slate-500 truncate">{subtitle}</p>
      </div>
    </div>
  );
}
