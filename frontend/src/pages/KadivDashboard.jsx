import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Users, LogOut, Plus, Trash2, X, Lock, KeyRound, ChevronLeft, ChevronRight, CloudCog, Download, Printer, History, Calendar, List, ExternalLink, Power } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import toast, { Toaster } from 'react-hot-toast';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

export default function KadivDashboard() {
  const navigate = useNavigate();
  const currentUser = useStore(state => state.currentUser);
  const logout = useStore(state => state.logout);
  const usersList = useStore(state => state.users);
  const contentsList = useStore(state => state.contents);
  const fetchUsers = useStore(state => state.fetchUsers);
  const fetchContents = useStore(state => state.fetchContents);
  const fetchAssignedMinbi = useStore(state => state.fetchAssignedMinbi);
  const addUser = useStore(state => state.addUser);
  const toggleUserStatus = useStore(state => state.toggleUserStatus);
  const changePassword = useStore(state => state.changePassword);
  const addContent = useStore(state => state.addContent);
  const deleteContent = useStore(state => state.deleteContent);
  
  const assignedMinbi = useStore(state => state.assignedMinbi);
  const assignMinbiToMonth = useStore(state => state.assignMinbiToMonth);
  const fetchActivityLogs = useStore(state => state.fetchActivityLogs);
  const activityLogs = useStore(state => state.activityLogs);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newUserData, setNewUserData] = useState({ nama: '', username: '', role: 'minbi' });
  const [newContent, setNewContent] = useState({ date: '', topic: '', platform: 'Feeds', picId: '' });
  const [passwordData, setPasswordData] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [driveConnected, setDriveConnected] = useState(false);
  const [driveLoading, setDriveLoading] = useState(false);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [viewType, setViewType] = useState('list'); // 'list' or 'calendar'
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);

  // Dynamic Month
  const [currentDate, setCurrentDate] = useState(new Date(2026, 5)); // June 2026
  const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  const monthLabel = currentDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  const goNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  const goPrevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));

  React.useEffect(() => {
    if (!currentUser || currentUser.role !== 'kadiv') {
      navigate('/login');
      return;
    }
    fetchUsers();
  }, [currentUser, navigate, fetchUsers]);

  React.useEffect(() => {
    fetchContents(currentMonth);
    fetchAssignedMinbi(currentMonth);
  }, [currentMonth, fetchContents, fetchAssignedMinbi]);

  React.useEffect(() => {
    if (activeTab === 'activity') {
      fetchActivityLogs();
    }
  }, [activeTab, fetchActivityLogs]);

  // Check Drive status
  React.useEffect(() => {
    const checkDrive = async () => {
      try {
        const { default: api } = await import('../services/api');
        const res = await api.get('/drive/status');
        setDriveConnected(res.data.data.connected);
      } catch { setDriveConnected(false); }
    };
    checkDrive();
  }, []);

  const handleConnectDrive = async () => {
    setDriveLoading(true);
    try {
      const { default: api } = await import('../services/api');
      const res = await api.get('/auth/google');
      window.open(res.data.data.url, '_blank', 'width=600,height=700');
      // Poll for connection
      const poll = setInterval(async () => {
        try {
          const status = await api.get('/drive/status');
          if (status.data.data.connected) {
            setDriveConnected(true);
            setDriveLoading(false);
            clearInterval(poll);
            toast.success('Google Drive berhasil terhubung!');
          }
        } catch {}
      }, 3000);
      setTimeout(() => { clearInterval(poll); setDriveLoading(false); }, 120000);
    } catch {
      toast.error('Gagal menghubungkan Drive');
      setDriveLoading(false);
    }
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
      setNewContent({ ...newContent, topic: '' });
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

  const handleAddUser = async (e) => {
    e.preventDefault();
    if (!newUserData.nama || !newUserData.username) {
      toast.error('Harap lengkapi data!'); return;
    }
    try {
      await addUser(newUserData);
      toast.success('Anggota berhasil ditambahkan!');
      setIsModalOpen(false);
      setNewUserData({ nama: '', username: '', role: 'minbi' });
    } catch (err) {
      // Error handled in store
    }
  };

  const handleAssignMinbi = async (e) => {
    const minbiId = parseInt(e.target.value);
    await assignMinbiToMonth(currentMonth, minbiId);
    toast.success('Smart Lock: Minbi berhasil ditugaskan!');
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

  const handleExportCSV = () => {
    if (currentMonthContents.length === 0) {
      toast.error('Tidak ada data untuk diekspor');
      return;
    }
    const headers = ['Tanggal', 'Topik', 'Platform', 'PIC', 'Status', 'Link File'];
    const rows = currentMonthContents.map(task => {
      const picUser = usersList.find(u => u.id === task.picId);
      return [
        task.date,
        `"${task.topic.replace(/"/g, '""')}"`,
        task.platform,
        picUser ? picUser.nama : 'Unknown',
        task.status === 'Completed' ? 'Selesai' : 'Menunggu',
        task.fileDriveUrl || ''
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `laporan_konten_${currentMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Laporan CSV berhasil diunduh!');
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

  const handlePrintPDF = () => {
    if (currentMonthContents.length === 0) {
      toast.error('Tidak ada data untuk dicetak');
      return;
    }
    const printWindow = window.open('', '_blank');
    const picNames = {};
    usersList.forEach(u => picNames[u.id] = u.nama);

    const rowsHtml = currentMonthContents.map((task, index) => {
      const day = task.date.split('-')[2];
      return `
        <tr>
          <td>${index + 1}</td>
          <td>${day} ${monthLabel.split(' ')[0]} ${task.date.split('-')[0]}</td>
          <td>${task.topic}</td>
          <td><span class="platform-badge">${task.platform}</span></td>
          <td>${picNames[task.picId] || 'Unknown'}</td>
          <td><span class="status-badge ${task.status === 'Completed' ? 'completed' : 'pending'}">${task.status === 'Completed' ? 'Selesai' : 'Menunggu'}</span></td>
        </tr>
      `;
    }).join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Laporan Jadwal Konten - ${monthLabel}</title>
        <style>
          body { font-family: 'Segoe UI', Helvetica, Arial, sans-serif; color: #1e293b; padding: 40px; margin: 0; }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; }
          .header h1 { margin: 0; font-size: 24px; color: #0f172a; }
          .header p { margin: 5px 0 0 0; color: #64748b; font-size: 14px; }
          .info-table { width: 100%; margin-bottom: 30px; font-size: 14px; }
          .info-table td { padding: 4px 0; }
          .info-table td.label { font-weight: bold; width: 150px; color: #475569; }
          table.data { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
          table.data th { background-color: #f8fafc; border: 1px solid #cbd5e1; padding: 12px 10px; text-align: left; font-weight: 600; color: #334155; }
          table.data td { border: 1px solid #e2e8f0; padding: 10px; color: #334155; }
          table.data tr:nth-child(even) { background-color: #f8fafc; }
          .platform-badge { background-color: #e0f2fe; color: #0369a1; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
          .status-badge { padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
          .status-badge.completed { background-color: #dcfce7; color: #15803d; }
          .status-badge.pending { background-color: #fef3c7; color: #b45309; }
          .footer { margin-top: 50px; text-align: right; font-size: 12px; color: #94a3b8; }
          @media print {
            body { padding: 20px; }
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>LAPORAN JADWAL TAYANG KONTEN</h1>
          <p>GenBI Universitas Negeri Gorontalo (UNG)</p>
        </div>
        <table class="info-table">
          <tr>
            <td class="label">Bulan / Tahun:</td>
            <td>${monthLabel}</td>
            <td class="label">Total Konten:</td>
            <td>${currentMonthContents.length} Jadwal</td>
          </tr>
          <tr>
            <td class="label">Kategori Laporan:</td>
            <td>Publikasi Media Sosial</td>
            <td class="label">Status Selesai:</td>
            <td>${completedCount} Konten Selesai (${((completedCount / (currentMonthContents.length || 1)) * 100).toFixed(0)}%)</td>
          </tr>
        </table>
        <table class="data">
          <thead>
            <tr>
              <th style="width: 40px;">No</th>
              <th style="width: 100px;">Tanggal</th>
              <th>Topik Konten</th>
              <th style="width: 90px;">Platform</th>
              <th style="width: 150px;">PIC</th>
              <th style="width: 90px;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
        <div class="footer">
          Dicetak otomatis oleh CP-Kominfo System pada ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
        </div>
        <script>
          window.onload = function() {
            window.print();
            setTimeout(function() { window.close(); }, 500);
          }
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (!currentUser) return null;

  const currentMonthContents = contentsList.filter(c => c.monthYear === currentMonth);
  const completedCount = currentMonthContents.filter(c => c.status === 'Completed').length;
  const notStartedCount = currentMonthContents.length - completedCount;
  const minbiUsers = usersList.filter(u => u.role === 'minbi');

  const filteredContents = currentMonthContents.filter(task => {
    const matchesSearch = task.topic.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPlatform = filterPlatform === 'All' || task.platform === filterPlatform;
    const matchesStatus = filterStatus === 'All' || 
      (filterStatus === 'Completed' ? task.status === 'Completed' : task.status !== 'Completed');
    return matchesSearch && matchesPlatform && matchesStatus;
  });

  // Chart data
  const chartData = [
    { name: 'Selesai', value: completedCount, color: '#10b981' },
    { name: 'Menunggu', value: notStartedCount, color: '#f59e0b' },
  ].filter(d => d.value > 0);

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
              <p className="text-xs text-slate-400">Master Control</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 flex-1">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Menu</div>
          <nav className="space-y-2">
            <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'dashboard' ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-[inset_0_0_12px_rgba(59,130,246,0.1)]' : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}>
              <LayoutDashboard size={20} /> <span className="font-medium">Dashboard Kadiv</span>
            </button>
            <button onClick={() => setActiveTab('schedule')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'schedule' ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-[inset_0_0_12px_rgba(59,130,246,0.1)]' : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}>
              <Calendar size={20} /> <span className="font-medium">Jadwal Konten</span>
            </button>
            <button onClick={() => setActiveTab('members')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'members' ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-[inset_0_0_12px_rgba(59,130,246,0.1)]' : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}>
              <Users size={20} /> <span className="font-medium">Anggota</span>
            </button>
            <button onClick={() => setActiveTab('activity')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'activity' ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-[inset_0_0_12px_rgba(59,130,246,0.1)]' : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}>
              <History size={20} /> <span className="font-medium">Riwayat Aktivitas</span>
            </button>
          </nav>
        </div>

        <div className="p-6">
          <div className="glass-card p-4 rounded-xl bg-slate-800/30 mb-4 border border-blue-500/30">
            <div className="flex items-center gap-3">
              <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.nama)}&background=3B82F6&color=fff`} alt="Avatar" className="w-10 h-10 rounded-full" />
              <div>
                <p className="text-sm font-semibold text-white truncate max-w-[120px]">{currentUser.nama}</p>
                <p className="text-xs text-blue-400">Kepala Divisi</p>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setIsPasswordModalOpen(true)} className="flex-1 flex items-center justify-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors px-2 py-2 border border-white/5 rounded-xl hover:bg-white/5">
              <KeyRound size={16} /> <span className="text-xs font-medium">Ganti PW</span>
            </button>
            <button onClick={handleLogout} className="flex-1 flex items-center justify-center gap-2 text-slate-400 hover:text-red-400 transition-colors px-2 py-2 border border-white/5 rounded-xl hover:bg-white/5">
              <LogOut size={16} /> <span className="text-xs font-medium">Logout</span>
            </button>
          </div>
          {/* Google Drive Status */}
          <div className="mt-3">
            {driveConnected ? (
              <div className="flex items-center gap-2 px-3 py-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-400 font-medium">
                <CloudCog size={14} /> Google Drive Terhubung ✓
              </div>
            ) : (
              <button onClick={handleConnectDrive} disabled={driveLoading} className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-400 hover:bg-amber-500/20 transition-colors font-medium">
                <CloudCog size={14} /> {driveLoading ? 'Menunggu login...' : 'Hubungkan Google Drive'}
              </button>
            )}
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:pl-0 pt-20 md:pt-4 pb-24 md:pb-4 overflow-y-auto w-full">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="min-h-full flex flex-col gap-6 max-w-7xl mx-auto pb-12">
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center px-2 gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white">
                {activeTab === 'dashboard' ? 'Dashboard Kadiv' : 
                 activeTab === 'schedule' ? 'Jadwal Konten' : 
                 activeTab === 'members' ? 'Kelola Anggota' : 'Riwayat Aktivitas'}
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                 {activeTab === 'dashboard' ? `Selamat datang, ${currentUser.nama}!` : 
                  activeTab === 'schedule' ? 'Daftar publikasi dan penjadwalan konten.' : 
                  activeTab === 'members' ? 'Manajemen akun untuk Minbi dan Tim Kreatif.' : 
                  'Daftar log aktivitas tim Kominfo.'}
              </p>
            </div>
            {activeTab === 'members' && (
              <button 
                onClick={() => setIsModalOpen(true)}
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-3 md:py-2 rounded-xl flex items-center gap-2 text-sm font-medium transition-colors w-full md:w-auto justify-center"
              >
                <Plus size={18} /> Tambah Anggota
              </button>
            )}
          </header>          {activeTab === 'dashboard' && (
            <>
              {/* Smart Lock Control */}
              <div className="glass-card bg-white/[0.02] border border-white/5 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-start md:items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                    <Lock size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Smart Lock Control</h3>
                    <p className="text-sm text-slate-400">Tentukan Minbi yang ditugaskan untuk {monthLabel}.</p>
                  </div>
                </div>
                <div className="w-full md:w-auto">
                  <select 
                    value={assignedMinbi[currentMonth] || ''} 
                    onChange={handleAssignMinbi}
                    className="w-full md:w-64 bg-slate-900 border border-blue-500/30 text-white rounded-xl p-3 focus:outline-none focus:border-blue-500 transition-colors"
                  >
                    <option value="" disabled>Pilih Minbi yang Bertugas</option>
                    {minbiUsers.map(u => (
                      <option key={u.id} value={u.id}>{u.nama} (@{u.username})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Total Anggota" value={usersList.length} subtitle="Aktif" gradient="from-purple-600/20 to-purple-400/5" border="border-purple-500/20" />
                <StatCard title="Total Konten" value={contentsList.length} subtitle={monthLabel} gradient="from-blue-600/20 to-blue-400/5" border="border-blue-500/20" />
                <StatCard title="Selesai" value={completedCount} subtitle="Di-upload" gradient="from-emerald-600/20 to-emerald-400/5" border="border-emerald-500/20" />
                <StatCard title="Menunggu" value={notStartedCount} subtitle="Sedang proses" gradient="from-amber-600/20 to-amber-400/5" border="border-amber-500/20" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Chart */}
                <div className="glass-card p-6 flex flex-col items-center justify-center bg-white/[0.02] border border-white/5 rounded-2xl min-h-[300px]">
                  {chartData.length > 0 ? (
                    <>
                      <h3 className="text-lg font-semibold text-white mb-4">Progres Konten — {monthLabel}</h3>
                      <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                          <Pie data={chartData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={5} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                            {chartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: 'white' }} />
                          <Legend wrapperStyle={{ color: '#94a3b8', fontSize: '14px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </>
                  ) : (
                    <p className="text-slate-400 text-sm">Belum ada data konten untuk bulan ini.</p>
                  )}
                </div>

                {/* Upcoming Deadlines Widget */}
                <div className="glass-card bg-white/[0.02] border border-white/5 rounded-2xl p-5 flex flex-col">
                  <h3 className="text-lg font-bold text-white mb-4">Deadline Terdekat (Menunggu)</h3>
                  {contentsList.filter(c => c.status === 'Not Started').length === 0 ? (
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-sm text-slate-400">Semua jadwal telah selesai atau belum ada jadwal menunggu.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                      {contentsList
                        .filter(c => c.status === 'Not Started')
                        .sort((a, b) => new Date(a.date) - new Date(b.date))
                        .slice(0, 5)
                        .map(task => {
                        const day = task.date.split('-')[2];
                        const picUser = usersList.find(u => u.id === task.picId);
                        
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
            </>
          )}

          {activeTab === 'schedule' && (
            <>
              {/* Month Selector */}
              <div className="flex items-center justify-between px-2">
                <button onClick={goPrevMonth} className="p-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-slate-400 hover:text-white"><ChevronLeft size={20} /></button>
                <h2 className="text-lg font-semibold text-white capitalize">{monthLabel}</h2>
                <button onClick={goNextMonth} className="p-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-slate-400 hover:text-white"><ChevronRight size={20} /></button>
              </div>

              {/* Tabel Jadwal Konten Kadiv */}
              <div className="glass-card flex flex-col bg-white/[0.02] border border-white/5 rounded-2xl w-full">
                <div className="p-4 md:p-5 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h2 className="font-semibold text-sm md:text-lg text-white">Daftar Tayang</h2>
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    <button 
                      onClick={() => setIsCalendarModalOpen(true)}
                      className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl font-medium transition-all text-sm bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20"
                      title="Lihat Kalender"
                    >
                      <Calendar size={16} /> <span>Lihat Kalender</span>
                    </button>
                    <button 
                      onClick={handleExportCSV}
                      className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl font-medium transition-all text-sm bg-white/5 hover:bg-white/10 text-slate-300 border border-white/15 hover:text-white"
                      title="Ekspor CSV"
                    >
                      <Download size={16} /> <span className="hidden md:inline">Ekspor CSV</span>
                    </button>
                    <button 
                      onClick={handlePrintPDF}
                      className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl font-medium transition-all text-sm bg-white/5 hover:bg-white/10 text-slate-300 border border-white/15 hover:text-white"
                      title="Cetak Laporan"
                    >
                      <Printer size={16} /> <span className="hidden md:inline">Cetak PDF</span>
                    </button>
                    <button 
                      onClick={() => setIsAddModalOpen(true)}
                      className="flex items-center justify-center gap-2 px-3 md:px-4 py-2 rounded-xl font-medium transition-all text-sm bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]"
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
                  <table className="w-full text-left border-collapse min-w-[600px]">
                    <thead>
                      <tr className="text-xs uppercase tracking-wider text-slate-400 border-b border-white/5 bg-white/[0.02]">
                        <th className="p-3 md:p-4 font-semibold">Tgl / Topik</th>
                        <th className="p-3 md:p-4 font-semibold">Platform</th>
                        <th className="p-3 md:p-4 font-semibold">PIC</th>
                        <th className="p-3 md:p-4 font-semibold">Status</th>
                        <th className="p-3 md:p-4 font-semibold">File</th>
                        <th className="p-3 md:p-4 font-semibold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredContents.map((task) => {
                        const picUser = usersList.find(u => u.id === task.picId);
                        const day = task.date.split('-')[2];
                        return (
                        <tr key={task.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="p-3 md:p-4 text-white">
                             <div className="text-xs text-slate-400">{day} {monthLabel.split(' ')[0]}</div>
                             <div className="font-medium text-sm md:text-base line-clamp-1">{task.topic}</div>
                          </td>
                          <td className="p-3 md:p-4">
                            <span className="px-2 py-1 rounded text-[10px] sm:text-xs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                              {task.platform}
                            </span>
                          </td>
                          <td className="p-3 md:p-4 text-slate-300 text-sm whitespace-nowrap">
                            <span>{picUser ? picUser.nama : 'Unknown'}</span>
                          </td>
                          <td className="p-3 md:p-4 whitespace-nowrap text-sm">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                              task.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            }`}>
                              {task.status === 'Completed' ? 'Selesai' : 'Menunggu'}
                            </span>
                          </td>
                          <td className="p-3 md:p-4 whitespace-nowrap text-sm text-slate-300">
                            {task.status === 'Completed' ? (
                              task.fileDriveUrl ? (
                                <a 
                                  href={task.fileDriveUrl} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 rounded-lg transition-colors text-xs font-semibold"
                                >
                                  <ExternalLink size={12} /> Unduh
                                </a>
                              ) : (
                                <span className="text-xs text-slate-500">Tanpa File</span>
                              )
                            ) : (
                              <span className="text-xs text-slate-600">—</span>
                            )}
                          </td>
                          <td className="p-3 md:p-4 text-right">
                            <button onClick={() => handleDeleteContent(task.id)} className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/20">
                              <Trash2 size={14} />
                            </button>
                          </td>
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
                      const picUser = usersList.find(u => u.id === task.picId);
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
                                <ExternalLink size={14} /> Unduh File
                              </a>
                            ) : task.status === 'Completed' ? (
                              <span className="flex-1 text-center py-2 bg-slate-800 text-slate-500 rounded-xl text-xs">Belum ada file</span>
                            ) : (
                              <span className="flex-1 text-center py-2 bg-slate-800/50 text-slate-500 rounded-xl text-xs">Belum dikerjakan</span>
                            )}

                            <button onClick={() => handleDeleteContent(task.id)} className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl border border-red-500/20 transition-colors" title="Hapus Jadwal">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'members' && (
             <div className="glass-card flex-1 flex flex-col overflow-hidden bg-white/[0.02] border border-white/5 rounded-2xl w-full">
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-left border-collapse min-w-[500px]">
                    <thead>
                      <tr className="text-xs uppercase tracking-wider text-slate-400 border-b border-white/5 bg-white/[0.02]">
                        <th className="p-4 font-semibold">Nama</th>
                        <th className="p-4 font-semibold">Peran</th>
                        <th className="p-4 font-semibold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {usersList.map((user) => (
                        <tr key={user.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="p-4 text-white">
                            <div className="font-medium flex items-center gap-2">
                              {user.nama}
                              {user.is_active === 0 && (
                                <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-red-500/20 text-red-400 border border-red-500/30">
                                  NONAKTIF
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400">@{user.username}</div>
                          </td>
                          <td className="p-4">
                            <span className={`px-2 py-1 rounded text-[10px] sm:text-xs font-medium border ${
                              user.role === 'kadiv' ? 'bg-blue-500/10 text-blue-300 border-blue-500/20' :
                              user.role === 'minbi' ? 'bg-purple-500/10 text-purple-300 border-purple-500/20' :
                              user.role === 'desain' ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20' :
                              'bg-amber-500/10 text-amber-300 border-amber-500/20'
                            }`}>
                              {user.role.toUpperCase()}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                             {user.role !== 'kadiv' && (
                                <button 
                                  onClick={async () => { 
                                    if(window.confirm(user.is_active === 0 ? 'Aktifkan kembali akun ini?' : 'Nonaktifkan akun ini? (Pengguna tidak akan bisa login)')) {
                                      await toggleUserStatus(user.id); 
                                      toast.success('Status diperbarui!'); 
                                    }
                                  }} 
                                  className={`p-2 rounded-lg transition-colors border ${
                                    user.is_active === 0 
                                    ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20' 
                                    : 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/20'
                                  }`}
                                  title={user.is_active === 0 ? "Aktifkan Akun" : "Nonaktifkan Akun"}
                                >
                                  <Power size={16} />
                                </button>
                             )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
             </div>
          )}

          {activeTab === 'activity' && (
            <div className="glass-card flex-1 flex flex-col overflow-hidden bg-white/[0.02] border border-white/5 rounded-2xl w-full">
              <div className="p-4 md:p-5 border-b border-white/5 flex justify-between items-center">
                <h2 className="font-semibold text-sm md:text-lg text-white">Log Aktivitas Tim</h2>
                <button 
                  onClick={fetchActivityLogs}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium border border-white/10 text-slate-300 hover:text-white transition-colors"
                >
                  Segarkan
                </button>
              </div>
              <div className="p-6 overflow-y-auto max-h-[600px]">
                {activityLogs.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center">Belum ada riwayat aktivitas.</p>
                ) : (
                  <div className="relative border-l border-white/10 pl-6 ml-3 space-y-8">
                    {activityLogs.map((log) => (
                      <div key={log.id} className="relative">
                        {/* Timeline Bullet */}
                        <div className="absolute -left-[30px] top-1.5 w-4 h-4 rounded-full bg-slate-900 border-2 border-blue-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                          <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                        </div>
                        {/* Log Card */}
                        <div className="glass-card bg-white/[0.01] hover:bg-white/[0.02] border border-white/5 p-4 rounded-xl transition-all">
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-white">{log.user_name}</span>
                              <span className="text-xs text-slate-400">@{log.user_username}</span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-500/10 text-blue-300 border border-blue-500/20">
                                {log.action}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-500">
                              {new Date(log.created_at).toLocaleString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                          <p className="text-sm text-slate-300 leading-relaxed">{log.details}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>
      </main>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-20 bg-[#0B0E14]/90 backdrop-blur-xl border-t border-white/10 z-50 flex items-center justify-around px-2 pb-2">
        <button onClick={() => setActiveTab('dashboard')} className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${activeTab === 'dashboard' ? 'text-blue-400' : 'text-slate-500'}`}>
          <LayoutDashboard size={24} className={activeTab === 'dashboard' ? 'drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]' : ''} />
          <span className="text-[10px] font-medium">Dashboard</span>
        </button>
        <button onClick={() => setActiveTab('schedule')} className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${activeTab === 'schedule' ? 'text-blue-400' : 'text-slate-500'}`}>
          <Calendar size={24} className={activeTab === 'schedule' ? 'drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]' : ''} />
          <span className="text-[10px] font-medium">Jadwal</span>
        </button>
        <button onClick={() => setActiveTab('members')} className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${activeTab === 'members' ? 'text-blue-400' : 'text-slate-500'}`}>
          <Users size={24} className={activeTab === 'members' ? 'drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]' : ''} />
          <span className="text-[10px] font-medium">Anggota</span>
        </button>
        <button onClick={() => setActiveTab('activity')} className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${activeTab === 'activity' ? 'text-blue-400' : 'text-slate-500'}`}>
          <History size={24} className={activeTab === 'activity' ? 'drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]' : ''} />
          <span className="text-[10px] font-medium">Riwayat</span>
        </button>
      </div>

      {/* Modal Tambah Anggota */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 pb-20 sm:pb-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
            <motion.div initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 100 }} className="relative bg-slate-900 border-t sm:border border-white/10 p-6 rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl">
               <div className="flex justify-between items-center mb-6">
                 <h3 className="text-xl font-bold text-white">Tambah Anggota</h3>
                 <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
               </div>
               <form onSubmit={handleAddUser} className="space-y-4">
                  <div>
                    <label className="text-sm text-slate-400 block mb-1">Nama Lengkap</label>
                    <input type="text" value={newUserData.nama} onChange={e => setNewUserData({...newUserData, nama: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none" required />
                  </div>
                  <div>
                    <label className="text-sm text-slate-400 block mb-1">Username</label>
                    <input type="text" value={newUserData.username} onChange={e => setNewUserData({...newUserData, username: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none" required />
                  </div>
                  <div>
                    <label className="text-sm text-slate-400 block mb-1">Peran (Role)</label>
                    <select value={newUserData.role} onChange={e => setNewUserData({...newUserData, role: e.target.value})} className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none">
                      <option value="minbi">Admin (Minbi)</option>
                      <option value="desain">Tim Desain</option>
                      <option value="fotovideo">Tim Foto & Video</option>
                    </select>
                  </div>
                  <div className="pt-2 flex gap-3 w-full">
                    <button type="submit" className="w-full px-4 py-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium">Simpan Anggota</button>
                  </div>
               </form>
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
        {/* Modal Tambah Jadwal (For Kadiv) */}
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
                        {usersList.filter(u => u.role === 'desain' || u.role === 'fotovideo' || u.role === 'minbi').map(u => (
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
                      const cellContents = contentsList.filter(c => c.date === cell.dateString);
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
    <div className={`glass-card p-4 md:p-5 border ${border} relative overflow-hidden group bg-white/[0.02] rounded-2xl w-full`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-50 group-hover:opacity-100 transition-opacity`} />
      <div className="relative z-10 flex flex-col h-full justify-between">
        <h3 className="text-slate-400 text-xs md:text-sm font-medium">{title}</h3>
        <div className="text-2xl md:text-3xl font-bold text-white mt-1 mb-1">{value}</div>
        <p className="text-[10px] md:text-xs text-slate-500">{subtitle}</p>
      </div>
    </div>
  );
}
