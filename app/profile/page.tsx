'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Mail, Phone, Save, Camera, X, Upload, Check, AlertCircle, Edit2, ArrowLeft, Ticket } from 'lucide-react';
import Navbar from '@/components/Navbar';
import supabase from '@/lib/supabaseClient';
import { useAuthStore } from '@/lib/store';
import toast from 'react-hot-toast';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import { ProfilePageSkeleton } from '@/components/SkeletonLoading';
import ImageCropper from '@/components/ImageCropper';

export default function ProfilePage() {
  const router = useRouter();
  const { user, profile, setProfile, isLoading: authLoading } = useAuthStore();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showCropper, setShowCropper] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [croppedBlob, setCroppedBlob] = useState<Blob | null>(null);
  const [editMode, setEditMode] = useState({
    name: false,
    email: false,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch profile 
  const fetchProfileData = useCallback(async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    if (data && !error) {
      setProfile(data);
    } else if (error) {
      console.error('Failed to load profile:', error);
    }
  }, [user, setProfile]);

  // Auto-refresh when tab becomes visible
  useAutoRefresh({
    enabled: !!user,
    onRefresh: fetchProfileData,
  });

  useEffect(() => {
    // Wait for auth to finish loading
    if (authLoading) {
      console.log('⏳ Waiting for auth to load...');
      return;
    }

    // Only redirect if auth is done loading and no user
    if (!user) {
      console.log('❌ No user found, redirecting to login');
      toast.error('Please login first');
      router.push('/login');
      return;
    }

    console.log('✅ User authenticated:', user.email);

    const fetchProfile = async () => {
      if (!profile) {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .single();

        if (data && !error) {
          setProfile(data);
        } else if (error) {
          toast.error('Failed to load profile');
          router.push('/');
        }
      }
    };

    fetchProfile();

    if (profile) {
      setFormData({
        name: profile.name || '',
        email: profile.email || '',
        phone: profile.phone || '',
      });
      if (profile.avatar_url) {
        setAvatarPreview(profile.avatar_url);
      }
    }
  }, [user, profile, router, setProfile, authLoading]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size should be less than 5MB');
        return;
      }

      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToCrop(reader.result as string);
        setShowCropper(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = (croppedImage: Blob) => {
    setCroppedBlob(croppedImage);
    const previewUrl = URL.createObjectURL(croppedImage);
    setAvatarPreview(previewUrl);
    setShowCropper(false);
    setShowImageModal(true);
  };

  const handleUploadAvatar = async () => {
    if (!croppedBlob || !user) return;

    setIsUploading(true);
    try {
      const fileName = `${Date.now()}.jpg`;
      const filePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('user-avatars')
        .upload(filePath, croppedBlob, {
          cacheControl: '3600',
          upsert: true,
          contentType: 'image/jpeg'
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('user-avatars')
        .getPublicUrl(filePath);

      const { data, error } = await supabase
        .from('users')
        .update({
          avatar_url: publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)
        .select()
        .single();

      if (error) throw error;

      setProfile(data);
      setShowImageModal(false);
      setCroppedBlob(null);
      setSelectedFile(null);
      toast.success('Profile picture updated successfully!');
    } catch (error: any) {
      console.error('Upload error:', error);
      
      if (error.message?.includes('Bucket not found')) {
        toast.error('Storage bucket not configured. Please contact administrator.');
      } else if (error.message?.includes('new row violates row-level security')) {
        toast.error('Permission denied. Please contact administrator.');
      } else {
        toast.error(error.message || 'Failed to upload image');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('users')
        .update({
          avatar_url: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)
        .select()
        .single();

      if (error) throw error;

      setProfile(data);
      setAvatarPreview(null);
      setSelectedFile(null);
      setCroppedBlob(null);
      setShowImageModal(false);
      toast.success('Profile picture removed');
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove image');
    }
  };

  const handleSubmit = async () => {
    if (!user) return;

    setIsLoading(true);

    try {
      if (formData.email !== profile?.email) {
        const { data: existingUser } = await supabase
          .from('users')
          .select('id')
          .eq('email', formData.email)
          .neq('id', user.id)
          .single();

        if (existingUser) {
          toast.error('Email already in use');
          setIsLoading(false);
          return;
        }
      }

      const { data, error } = await supabase
        .from('users')
        .update({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)
        .select()
        .single();

      if (error) throw error;

      setProfile(data);
      setEditMode({ name: false, email: false });
      toast.success('Profile updated successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  // Show loading skeleton while auth is initializing
  if (authLoading || (!profile && user)) {
    return (
      <div className="min-h-screen bg-slate-900">
        <Navbar />
        <ProfilePageSkeleton />
      </div>
    );
  }

  if (!profile) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navbar />

      <div className="pt-20 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <button
              onClick={() => router.push('/')}
              className="flex items-center gap-2 text-slate-400 hover:text-white transition mb-4 group cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform " />
              <span className="text-sm font-medium">Back to Home</span>
            </button>
            
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-purple-600/20 p-3 rounded-xl backdrop-blur-sm">
                <User className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-white">My Profile</h1>
                <p className="text-slate-400 mt-1">Manage your account information and preferences</p>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="lg:col-span-1"
            >
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 overflow-hidden sticky top-24">
                <div className="bg-gradient-to-r from-purple-600/10 to-pink-600/10 border-b border-slate-700/50 p-6">
                  <div className="relative w-32 h-32 mx-auto mb-4">
                    <div className="w-full h-full rounded-2xl overflow-hidden border-4 border-slate-700 bg-slate-900">
                      {avatarPreview ? (
                        <img 
                          src={avatarPreview} 
                          alt={profile.name || 'Profile'} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-600 to-pink-600">
                          <User className="w-16 h-16 text-white" />
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute bottom-0 right-0 p-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition shadow-lg"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </div>
                  <h2 className="text-xl font-bold text-white text-center mb-1">
                    {profile.name || 'User'}
                  </h2>
                  <p className="text-slate-400 text-sm text-center mb-3">{profile.email}</p>
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-purple-600/20 backdrop-blur-sm rounded-full text-sm font-semibold text-purple-300 border border-purple-500/30">
                    <Check className="w-3 h-3" />
                    {profile.role === 'admin' ? 'Administrator' : 'User'}
                  </span>

                  <div className="mt-6 pt-6 border-t border-slate-700">
                    <div className="text-left space-y-3">
                      {profile.created_at && (
                        <div>
                          <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Member Since</p>
                          <p className="text-sm text-slate-300 font-medium">
                            {new Date(profile.created_at).toLocaleDateString('en-US', { 
                              month: 'long', 
                              year: 'numeric' 
                            })}
                          </p>
                        </div>
                      )}
                      {profile.updated_at && (
                        <div>
                          <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Last Updated</p>
                          <p className="text-sm text-slate-300 font-medium">
                            {new Date(profile.updated_at).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric',
                              year: 'numeric' 
                            })}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="lg:col-span-2 space-y-6"
            >
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 overflow-hidden">
                <div className="bg-gradient-to-r from-purple-600/10 to-pink-600/10 border-b border-slate-700/50 p-6">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Edit2 className="w-5 h-5 text-purple-400" />
                    Personal Information
                  </h2>
                  <p className="text-slate-400 text-sm mt-1">Update your personal details</p>
                </div>

                <div className="p-6 space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-slate-300">
                        Full Name
                      </label>
                      <button
                        type="button"
                        onClick={() => setEditMode({ ...editMode, name: !editMode.name })}
                        className="text-xs text-purple-400 hover:text-purple-300 transition"
                      >
                        {editMode.name ? 'Cancel' : 'Edit'}
                      </button>
                    </div>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        disabled={!editMode.name}
                        className={`w-full pl-10 pr-4 py-3 bg-slate-900/50 border rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition ${
                          editMode.name ? 'border-slate-600' : 'border-slate-700/50 cursor-not-allowed opacity-70'
                        }`}
                        placeholder="Your full name"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-slate-300">
                        Email Address
                      </label>
                      <button
                        type="button"
                        onClick={() => setEditMode({ ...editMode, email: !editMode.email })}
                        className="text-xs text-purple-400 hover:text-purple-300 transition"
                      >
                        {editMode.email ? 'Cancel' : 'Edit'}
                      </button>
                    </div>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        disabled={!editMode.email}
                        className={`w-full pl-10 pr-4 py-3 bg-slate-900/50 border rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition ${
                          editMode.email ? 'border-slate-600' : 'border-slate-700/50 cursor-not-allowed opacity-70'
                        }`}
                        placeholder="your.email@example.com"
                        required
                      />
                    </div>
                    {editMode.email && (
                      <div className="flex items-start gap-2 mt-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                        <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-300">
                          Changing your email will update your login credentials
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        className="w-full pl-10 pr-4 py-3 bg-slate-900/50 border border-slate-600 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                        placeholder="08123456789"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={handleSubmit}
                      disabled={isLoading}
                      className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-xl transition transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 shadow-lg shadow-purple-500/20"
                    >
                      {isLoading ? (
                        <>
                          <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-5 h-5" />
                          Save Changes
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* My Bookings Button */}
              <button
                onClick={() => router.push('/bookings')}
                className="w-full bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 overflow-hidden hover:border-purple-500/50 transition-all hover:shadow-lg hover:shadow-purple-500/20 group cursor-pointer"
              >
                <div className="bg-gradient-to-r from-purple-600/10 to-pink-600/10 p-6">
                  <div className="flex items-center justify-between">
                    <div className="text-left">
                      <h2 className="text-xl font-bold text-white flex items-center gap-2 group-hover:text-purple-400 transition mb-2">
                        <Ticket className="w-5 h-5 text-purple-400" />
                        My Bookings
                      </h2>
                    </div>
                    <div className="text-purple-400 group-hover:translate-x-1 transition-transform">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </div>
              </button>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Image Cropper Modal */}
      {showCropper && imageToCrop && (
        <ImageCropper
          image={imageToCrop}
          onCropComplete={handleCropComplete}
          onCancel={() => {
            setShowCropper(false);
            setImageToCrop(null);
            setSelectedFile(null);
          }}
          aspectRatio={1}
        />
      )}

      {/* Upload Confirmation Modal */}
      <AnimatePresence>
        {showImageModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
              onClick={() => !isUploading && setShowImageModal(false)}
            />
            <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-slate-800 rounded-2xl border border-slate-700 max-w-md w-full overflow-hidden"
              >
                <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-4 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Upload className="w-5 h-5" />
                    Update Profile Picture
                  </h3>
                  <button
                    onClick={() => !isUploading && setShowImageModal(false)}
                    disabled={isUploading}
                    className="text-white hover:bg-white/20 p-1 rounded-lg transition disabled:opacity-50"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6">
                  <div className="mb-6">
                    <div className="w-48 h-48 mx-auto rounded-2xl overflow-hidden border-4 border-slate-700 bg-slate-900">
                      {avatarPreview ? (
                        <img 
                          src={avatarPreview} 
                          alt="Preview" 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-600 to-pink-600">
                          <User className="w-24 h-24 text-white" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-3">
                    {avatarPreview && profile?.avatar_url && (
                      <button
                        onClick={handleRemoveAvatar}
                        disabled={isUploading}
                        className="flex-1 py-3 bg-red-600/20 hover:bg-red-600/30 text-red-400 font-semibold rounded-xl transition border border-red-500/30 disabled:opacity-50"
                      >
                        Remove
                      </button>
                    )}
                    <button
                      onClick={handleUploadAvatar}
                      disabled={isUploading || !croppedBlob}
                      className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isUploading ? (
                        <>
                          <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Check className="w-5 h-5" />
                          Upload
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}