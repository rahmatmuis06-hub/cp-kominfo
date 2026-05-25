import { create } from 'zustand';
import api from '../services/api';
import toast from 'react-hot-toast';

export const useStore = create((set, get) => ({
  // Authentication State
  currentUser: JSON.parse(localStorage.getItem('currentUser')) || null,
  
  login: async (username, password) => {
    try {
      const response = await api.post('/auth/login', { username, password });
      const { token, user } = response.data.data;
      
      localStorage.setItem('jwt_token', token);
      localStorage.setItem('currentUser', JSON.stringify(user));
      
      set({ currentUser: user });
      return true;
    } catch (error) {
      console.error('Login Error:', error);
      return false;
    }
  },
  
  logout: () => {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('currentUser');
    set({ currentUser: null, users: [], contents: [], assignedMinbi: {} });
  },

  // Data State
  users: [],
  contents: [],
  activityLogs: [],
  
  // Settings State
  assignedMinbi: {}, // Format: { '2026-06': minbi_id }
  
  // Actions for Users
  fetchUsers: async () => {
    try {
      const response = await api.get('/users');
      set({ users: response.data.data });
    } catch (error) {
      toast.error('Gagal memuat data pengguna');
    }
  },
  
  addUser: async (newUser) => {
    try {
      await api.post('/users', newUser);
      await get().fetchUsers(); // Refresh data
    } catch (error) {
      const msg = error.response?.data?.message || 'Gagal menambah pengguna';
      toast.error(msg);
      throw error;
    }
  },
  
  toggleUserStatus: async (id) => {
    try {
      await api.patch(`/users/${id}/toggle-status`);
      await get().fetchUsers(); // Refresh data to get updated is_active
    } catch (error) {
      toast.error('Gagal memperbarui status pengguna');
    }
  },

  // Actions for Contents
  fetchContents: async (monthYear) => {
    try {
      const response = await api.get(`/contents?month=${monthYear}`);
      // Mapping API response to match UI variables
      const formattedContents = response.data.data.map(c => ({
        id: c.id,
        topic: c.topic,
        date: c.tanggal,
        platform: c.platform,
        picId: c.pic_id,
        status: c.status,
        monthYear: c.month_year,
        pic_name: c.pic_name,
        fileDriveUrl: c.file_drive_url || null
      }));
      set({ contents: formattedContents });
    } catch (error) {
      toast.error('Gagal memuat jadwal konten');
    }
  },
  
  addContent: async (newContent) => {
    try {
      // Mapping UI variables to match API requirements
      const payload = {
        topic: newContent.topic,
        tanggal: newContent.date,
        platform: newContent.platform,
        pic_id: newContent.picId,
        month_year: newContent.monthYear
      };
      await api.post('/contents', payload);
      await get().fetchContents(newContent.monthYear); // Refresh data
    } catch (error) {
      const msg = error.response?.data?.message || 'Gagal menambah konten';
      toast.error(msg);
      throw error;
    }
  },
  
  updateContentStatus: async (id, status, monthYear) => {
    try {
      await api.patch(`/contents/${id}/status`, { status });
      await get().fetchContents(monthYear);
    } catch (error) {
      toast.error('Gagal update status konten');
    }
  },

  resetFile: async (id, monthYear) => {
    try {
      await api.patch(`/contents/${id}/reset-file`);
      await get().fetchContents(monthYear);
      return true;
    } catch (error) {
      toast.error('Gagal menghapus file');
      return false;
    }
  },

  // Actions for Settings
  fetchAssignedMinbi: async (monthYear) => {
    try {
      const response = await api.get(`/settings/assigned-minbi/${monthYear}`);
      const assignedId = response.data.data.assigned_minbi;
      set((state) => ({
        assignedMinbi: { ...state.assignedMinbi, [monthYear]: assignedId }
      }));
    } catch (error) {
      console.error('Failed to fetch smart lock data');
    }
  },
  
  assignMinbiToMonth: async (monthYear, minbiId) => {
    try {
      await api.post('/settings/assigned-minbi', { month_year: monthYear, minbi_id: minbiId });
      set((state) => ({
        assignedMinbi: { ...state.assignedMinbi, [monthYear]: minbiId }
      }));
    } catch (error) {
      toast.error('Gagal menyimpan pengaturan Smart Lock');
    }
  },

  // Delete Content
  deleteContent: async (id, monthYear) => {
    try {
      await api.delete(`/contents/${id}`);
      await get().fetchContents(monthYear);
    } catch (error) {
      const msg = error.response?.data?.message || 'Gagal menghapus konten';
      toast.error(msg);
    }
  },

  // Change Password
  changePassword: async (oldPassword, newPassword) => {
    try {
      await api.patch('/users/password', { old_password: oldPassword, new_password: newPassword });
      return true;
    } catch (error) {
      const msg = error.response?.data?.message || 'Gagal mengubah password';
      toast.error(msg);
      return false;
    }
  },

  // Google Drive Actions
  driveFolders: [],
  driveLoading: false,

  listDriveFolders: async (parentId) => {
    set({ driveLoading: true });
    try {
      const url = parentId ? `/drive/folders?parent_id=${parentId}` : '/drive/folders';
      const response = await api.get(url);
      set({ driveFolders: response.data.data.folders, driveLoading: false });
      return response.data.data;
    } catch (error) {
      set({ driveLoading: false });
      toast.error('Gagal memuat folder Drive');
      return null;
    }
  },

  createDriveFolder: async (name, parentId) => {
    try {
      const response = await api.post('/drive/folders', { name, parent_id: parentId });
      toast.success('Folder berhasil dibuat!');
      return response.data.data;
    } catch (error) {
      toast.error('Gagal membuat folder');
      return null;
    }
  },

  uploadToDrive: async (contentId, file, folderId, onProgress) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder_id', folderId);

      const response = await api.post(`/contents/${contentId}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (onProgress) onProgress(Math.round((e.loaded * 100) / e.total));
        }
      });
      return response.data.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Gagal upload ke Google Drive';
      toast.error(msg);
      return null;
    }
  },

  // Actions for Activity Logs
  fetchActivityLogs: async () => {
    try {
      const response = await api.get('/activity-logs');
      set({ activityLogs: response.data.data });
    } catch (error) {
      console.error('Failed to fetch activity logs');
    }
  }
}));
