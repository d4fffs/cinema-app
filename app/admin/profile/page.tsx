'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { User, Mail, Phone, Save, Camera, X, Upload, Check, AlertCircle, Edit2 } from 'lucide-react';
import supabase from '@/lib/supabaseClient';
import { useAuthStore } from '@/lib/store';
import toast from 'react-hot-toast';
import { ProfilePageSkeleton } from '@/components/SkeletonLoading';
import ImageCropper from '@/components/ImageCropper';

export default function AdminProfilePage() {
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

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user) {
      toast.error('Please login first');
      router.push('/login');
      return;
    }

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
          router.push('/admin/dashboard');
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
      setAvatarPreview(publicUrl);
      setShowImageModal(false);
      setSelectedFile(null);
      setCroppedBlob(null);
      toast.success('Avatar updated successfully');
    } catch (error: any) {
      console.error('Error uploading avatar:', error);
      
      // Handle specific errors
      if (error.message?.includes('Bucket not found')) {
        toast.error('Storage bucket not configured. Please contact administrator.');
      } else if (error.message?.includes('new row violates row-level security')) {
        toast.error('Permission denied. Please contact administrator.');
      } else {
        toast.error(error.message || 'Failed to upload avatar');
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({
          name: formData.name,
          phone: formData.phone,
        })
        .eq('id', user.id);

      if (error) throw error;

      setProfile({
        ...profile!,
        name: formData.name,
        phone: formData.phone,
      });

      toast.success('Profile updated successfully');
      setEditMode({ name: false, email: false });
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  // Show skeleton loading while auth is initializing
  if (authLoading || (!profile && user)) {
    return (
      <div className="w-full max-w-4xl mx-auto">
        <ProfilePageSkeleton />
      </div>
    );
  }

  if (!user || !profile) {
    return null;
  }

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Admin Profile</h1>
        <p className="text-slate-400">Manage your admin account settings</p>
      </div>

      {/* Profile Card */}
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 overflow-hidden">
        {/* Avatar Section */}
        <div className="p-8 border-b border-slate-700">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative group">
              <div className="w-32 h-32 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 p-1">
                <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center overflow-hidden">
                  {avatarPreview ? (
                    <img
                      src={avatarPreview}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-16 h-16 text-slate-400" />
                  )}
                </div>
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-2 bg-purple-600 hover:bg-purple-700 rounded-full text-white transition shadow-lg"
              >
                <Camera className="w-5 h-5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>

            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-2xl font-bold text-white mb-1">
                {profile.name || 'Admin User'}
              </h2>
              <p className="text-slate-400 mb-2">{profile.email}</p>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-600/20 text-purple-400 rounded-full text-sm font-medium">
                <Check className="w-4 h-4" />
                Admin Account
              </div>
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {/* Name Field */}
          <div>
            <label className="block text-slate-400 mb-2 text-sm font-medium">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                disabled={!editMode.name}
                className="w-full bg-slate-900/50 border border-slate-700 rounded-lg pl-12 pr-12 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
                placeholder="Enter your name"
              />
              <button
                type="button"
                onClick={() => setEditMode({ ...editMode, name: !editMode.name })}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-400 transition"
              >
                <Edit2 className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Email Field (Read-only) */}
          <div>
            <label className="block text-slate-400 mb-2 text-sm font-medium">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="email"
                name="email"
                value={formData.email}
                disabled
                className="w-full bg-slate-900/30 border border-slate-700/50 rounded-lg pl-12 pr-4 py-3 text-slate-500 cursor-not-allowed"
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">Email cannot be changed</p>
          </div>

          {/* Phone Field */}
          <div>
            <label className="block text-slate-400 mb-2 text-sm font-medium">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full bg-slate-900/50 border border-slate-700 rounded-lg pl-12 pr-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-600 transition"
                placeholder="Enter phone number"
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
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
        </form>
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

      {/* Image Upload Modal */}
      {showImageModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Upload Avatar</h3>
              <button
                onClick={() => {
                  setShowImageModal(false);
                  setSelectedFile(null);
                  setCroppedBlob(null);
                }}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-6">
              <div className="w-full aspect-square rounded-lg overflow-hidden bg-slate-900">
                {avatarPreview && (
                  <img
                    src={avatarPreview}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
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
                onClick={() => {
                  setShowImageModal(false);
                  setSelectedFile(null);
                  setCroppedBlob(null);
                  if (profile?.avatar_url) {
                    setAvatarPreview(profile.avatar_url);
                  }
                }}
                className="flex-1 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleUploadAvatar}
                disabled={isUploading || !croppedBlob}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUploading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5" />
                    Upload
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
