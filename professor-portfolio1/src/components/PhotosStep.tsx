import React, { useState } from 'react';
import {
  Home,
  ChevronRight,
  Image as ImageIcon,
  Upload,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Link,
  Camera
} from 'lucide-react';
import { RegistrationStepTracker } from './RegistrationStepTracker';
import { PhotoRecord } from '../types';

export interface PhotosData {
  photos: PhotoRecord[];
}

interface PhotosStepProps {
  initialData?: PhotoRecord[];
  defaultInstitution?: string;
  onNavigateHome: () => void;
  onBack: () => void;
  onProceed: (data: PhotosData) => void;
  onSkip: () => void;
  isSaving?: boolean;
}

const STOCK_GALLERY_IMAGES = [
  {
    title: 'Academic Faculty Convocation',
    subtitle: 'University Annual Convocation Ceremony',
    imageUrl: '/assets/extracted/achieve_teaching.jpg'
  },
  {
    title: 'Research Laboratory & Guidance',
    subtitle: 'Advanced Computing & AI Research Lab',
    imageUrl: '/assets/extracted/achieve_patent.jpg'
  },
  {
    title: 'International Keynote Address',
    subtitle: 'Conference Hall Auditorium',
    imageUrl: '/assets/extracted/achieve_award.jpg'
  }
];

export const PhotosStep: React.FC<PhotosStepProps> = ({
  initialData,
  defaultInstitution = 'Academic Institution',
  onNavigateHome,
  onBack,
  onProceed,
  onSkip,
  isSaving = false
}) => {
  const [photos, setPhotos] = useState<PhotoRecord[]>(
    initialData && initialData.length > 0
      ? initialData
      : [
          {
            id: 'photo-1',
            title: 'Faculty Convocation Ceremony',
            subtitle: `${defaultInstitution}, 2024`,
            imageUrl: '/assets/extracted/achieve_teaching.jpg'
          }
        ]
  );

  const handleAddPhoto = () => {
    const nextIdx = photos.length % STOCK_GALLERY_IMAGES.length;
    const stock = STOCK_GALLERY_IMAGES[nextIdx];
    setPhotos((prev) => [
      ...prev,
      {
        id: `photo-${Date.now()}-${prev.length}`,
        title: stock.title,
        subtitle: `${defaultInstitution}, 2024`,
        imageUrl: stock.imageUrl
      }
    ]);
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdatePhoto = (
    index: number,
    field: keyof PhotoRecord,
    value: string
  ) => {
    setPhotos((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleFileUpload = (index: number, file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        handleUpdatePhoto(index, 'imageUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const clean = photos
      .filter((p) => (p.title || '').trim() && (p.imageUrl || '').trim())
      .map((p, i) => ({
        ...p,
        id: p.id || `p-${Date.now()}-${i}`,
        title: (p.title || '').trim(),
        subtitle: (p.subtitle || '').trim() || defaultInstitution
      }));

    onProceed({
      photos: clean.length > 0 ? clean : photos
    });
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs font-medium text-gray-500">
        <button
          onClick={onNavigateHome}
          className="flex items-center gap-1.5 text-gray-600 hover:text-[#54258A] transition-colors cursor-pointer"
        >
          <Home className="w-3.5 h-3.5 text-[#54258A]" />
          <span>Home</span>
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
        <span className="text-gray-600">Register</span>
        <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
        <span className="font-bold text-[#54258A]">Academic Photos</span>
      </nav>

      {/* Main Container */}
      <div className="w-full max-w-7xl mx-auto space-y-6">
        {/* Step Tracker (Step 6 of 6) */}
        <RegistrationStepTracker currentStep={6} />

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Header Card */}
          <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 text-center space-y-1 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center mx-auto mb-2 shadow-xs">
              <Camera className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#403047]">
              Photos & <span className="text-[#54258A]">Academic Gallery</span>
            </h1>
            <p className="text-xs text-gray-500 font-medium max-w-lg mx-auto">
              Showcase your convocation moments, lecture halls, laboratory research, and conference presentations
            </p>
          </div>

          {/* Photos List Card */}
          <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200/80 gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-[#403047]">
                    Gallery Photos ({photos.length})
                  </h2>
                  <p className="text-xs text-gray-500">
                    Upload photos or use academic preview images
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddPhoto}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ffffff] hover:bg-[#ffe2ee] text-[#54258A] font-bold text-xs border border-[#f3bcd5] transition-colors cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Photo</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {photos.map((item, index) => (
                <div
                  key={item.id || index}
                  className="p-4 rounded-2xl bg-[#fffbfc] border border-[#f5c2d9] space-y-3 relative flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between pb-1">
                    <span className="text-xs font-bold text-[#54258A] uppercase tracking-wider">
                      Photo #{index + 1}
                    </span>
                    {photos.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(index)}
                        className="text-gray-400 hover:text-red-500 p-1 rounded-lg transition-colors cursor-pointer"
                        title="Remove photo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Image Preview & Upload Container */}
                  <div className="relative aspect-video rounded-xl overflow-hidden border border-[#f3bcd5] bg-gray-100 group">
                    <img
                      src={item.imageUrl}
                      alt={item.title || 'Academic Gallery'}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          '/assets/extracted/achieve_teaching.jpg';
                      }}
                    />

                    {/* Overlay upload button */}
                    <label className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 cursor-pointer text-white text-xs font-semibold">
                      <Upload className="w-5 h-5" />
                      <span>Click to upload image</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            handleFileUpload(index, e.target.files[0]);
                          }
                        }}
                      />
                    </label>
                  </div>

                  {/* Photo Title */}
                  <div>
                    <label className="block text-[11px] font-bold text-[#403047] mb-1">
                      Photo Title / Event
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Keynote Presentation 2024"
                      value={item.title}
                      onChange={(e) =>
                        handleUpdatePhoto(index, 'title', e.target.value)
                      }
                      className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none"
                    />
                  </div>

                  {/* Subtitle / Venue */}
                  <div>
                    <label className="block text-[11px] font-bold text-[#403047] mb-1">
                      Venue / Description
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. University Convention Center"
                      value={item.subtitle}
                      onChange={(e) =>
                        handleUpdatePhoto(index, 'subtitle', e.target.value)
                      }
                      className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none"
                    />
                  </div>

                  {/* Or Custom URL */}
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">
                      Or Paste Image URL
                    </label>
                    <div className="relative">
                      <Link className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
                      <input
                        type="text"
                        placeholder="https://example.com/photo.jpg"
                        value={(item.imageUrl || '').startsWith('data:') ? '' : (item.imageUrl || '')}
                        onChange={(e) =>
                          handleUpdatePhoto(index, 'imageUrl', e.target.value)
                        }
                        className="w-full pl-7 pr-2 py-1.5 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-lg text-[11px] text-[#403047] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Action Buttons with Clear Skip Option */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onBack}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-gray-300 bg-white hover:bg-gray-50 text-[#403047] font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <div className="w-full sm:w-auto flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onSkip}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-[#f3bcd5] bg-[#ffffff] hover:bg-[#ffe8f1] text-[#54258A] font-semibold text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                <span>Skip & Finish Registration</span>
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-[#54258A] hover:bg-[#54258A] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#54258A]/20 transition-all cursor-pointer disabled:opacity-60"
              >
                <span>{isSaving ? 'Finalizing Registration...' : 'Save & Complete Registration'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
