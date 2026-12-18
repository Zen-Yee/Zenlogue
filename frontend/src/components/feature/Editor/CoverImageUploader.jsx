import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { createClient } from '@supabase/supabase-js';

const API_URL = import.meta.env.VITE_API_URL;
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

const BUCKET_NAME = 'post-images';
const MAX_FILE_SIZE_MB = 10;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function CoverImageUploader({
  initialPreviewUrl = null,
  onUploadSuccess,
  onRemove,
  onUploadingChange
}) {
  const [previewUrl, setPreviewUrl] = useState(initialPreviewUrl);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setPreviewUrl(initialPreviewUrl);
  }, [initialPreviewUrl]);

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => { onUploadingChange?.(isUploading); }, [isUploading]);

  const handleFileSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`Image must be smaller than ${MAX_FILE_SIZE_MB}MB.`);
      return;
    }

    setPreviewUrl(URL.createObjectURL(file));
    setIsUploading(true);

    try {
      // 1. Request signed upload token (sends HTTP-only auth cookie)
      const res = await axios.post(
        `${API_URL}/api/media/upload-url`,
        { fileName: file.name, contentType: file.type, fileSize: file.size },
        { withCredentials: true }
      );
      const sign = res.data.data;

      // 2. Upload directly to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .uploadToSignedUrl(sign.storagePath, sign.token, file, {
          contentType: file.type,
          cacheControl: "31536000",
        });
      if (uploadError) throw uploadError;

      // 3. Pass the publicUrl directly to PostEditor
      onUploadSuccess?.(sign.publicUrl);
    } catch (err) {
      const message =
        err.response?.data?.message || err.message || 'Upload failed.';
      setError(message);
      setPreviewUrl(initialPreviewUrl);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemove = () => {
    setPreviewUrl(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onRemove?.();
  };

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_TYPES.join(',')}
        onChange={handleFileSelect}
        disabled={isUploading}
        hidden
      />

      {!previewUrl ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
        >
          Add Cover Image
        </button>
      ) : (
        <div>
          <img src={previewUrl} alt="Cover preview" />

          {isUploading ? (
            <span>Uploading...</span>
          ) : (
            <div>
              <button type="button" onClick={() => fileInputRef.current?.click()}>
                Replace
              </button>
              <button type="button" onClick={handleRemove}>
                Remove
              </button>
            </div>
          )}
        </div>
      )}

      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export default CoverImageUploader;
