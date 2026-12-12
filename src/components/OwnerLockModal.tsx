import React from 'react';
import { X, ShieldCheck, LogIn, Lock } from 'lucide-react';
import { Lang } from '../types';

interface OwnerLockModalProps {
  isOpen: boolean;
  lang: Lang;
  authError: string | null;
  isSigningIn: boolean;
  onClose: () => void;
  onGoogleSignIn: () => void;
}

export const OwnerLockModal: React.FC<OwnerLockModalProps> = ({
  isOpen,
  lang,
  authError,
  isSigningIn,
  onClose,
  onGoogleSignIn,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#0a2463] to-[#1649b8] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-amber-300" />
            <h3 className="text-base font-bold">
              {lang === 'hi'
                ? 'केवल मालिक प्रवेश (Owner Only)'
                : 'Owner-Only Access'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-slate-700">
            <div className="mb-1 flex items-center gap-2 font-bold text-[#0a2463]">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              {lang === 'hi'
                ? 'पूर्ण सुरक्षा लॉक चालू है'
                : 'Strict Owner Protection Active'}
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              {lang === 'hi'
                ? 'इस पोर्टल में कोई भी बदलाव (एडिट), नई सेवा जोड़ना, या विज़िटर रिपोर्ट देखना केवल मालिक के Google अकाउंट से ही संभव है। कोई अन्य व्यक्ति कुछ भी एडिट नहीं कर सकता।'
                : 'Only the verified shop owner Google account can edit content, manage services, or view visitor analytics.'}
            </p>
          </div>

          {authError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={isSigningIn}
            onClick={onGoogleSignIn}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0a2463] px-4 text-sm font-bold text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
          >
            <LogIn className="h-4 w-4" />
            {isSigningIn
              ? lang === 'hi'
                ? 'जांच हो रही है...'
                : 'Verifying...'
              : lang === 'hi'
              ? 'Google से मालिक लॉगिन करें'
              : 'Sign in with Owner Google Account'}
          </button>
        </div>
      </div>
    </div>
  );
};
