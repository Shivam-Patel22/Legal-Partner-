import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, Pressable } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { Camera, FileText, Image as ImageIcon, Trash2, Upload } from 'lucide-react-native';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import {
  formatFileSize,
  normalizeImageMime,
  validateDocumentFile,
  validateLogoDataUrl,
} from '../../utils/uploadHelpers';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export interface UploadedVerificationDoc {
  title: string;
  documentId?: string;
  fileName?: string;
  sizeBytes?: number;
}

export function CompanyLogoPicker({
  logoUrl,
  onChange,
}: {
  logoUrl: string;
  onChange: (nextDataUrl: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickLogo = async (source: 'gallery' | 'camera') => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const perm =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!perm.granted) {
        setError(
          source === 'camera'
            ? 'Camera permission is required to capture a logo.'
            : 'Photo library permission is required to choose a logo.'
        );
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.45,
              base64: true,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.45,
              base64: true,
            });

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      if (!asset.base64) {
        setError('Unable to read selected image. Please try another image.');
        return;
      }

      const mimeType = normalizeImageMime(asset.mimeType, asset.fileName) || 'image/jpeg';
      const dataUrl = `data:${mimeType};base64,${asset.base64}`;
      const check = validateLogoDataUrl({ mimeType, dataUrl });
      if (!check.ok) {
        setError(check.error);
        return;
      }

      onChange(dataUrl);
    } catch {
      setError('Unable to select logo image. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.section}>
      <Text style={styles.label}>Company Logo (PNG/JPG)</Text>
      {logoUrl ? (
        <View style={styles.logoPreviewRow}>
          <Image source={{ uri: logoUrl }} style={styles.logoPreview} resizeMode="contain" />
          <Pressable
            onPress={() => {
              onChange('');
              setError(null);
            }}
            style={styles.removeBtn}
            accessibilityRole="button"
            accessibilityLabel="Remove logo"
          >
            <Trash2 size={16} color={colors.semantic.error} />
            <Text style={styles.removeText}>Remove</Text>
          </Pressable>
        </View>
      ) : null}
      <View style={styles.btnRow}>
        <View style={styles.flex}>
          <Button
            label={logoUrl ? 'Replace' : 'Gallery'}
            variant="outline"
            loading={busy}
            icon={<ImageIcon size={14} color={colors.navy.primary} />}
            onPress={() => void pickLogo('gallery')}
          />
        </View>
        <View style={styles.flex}>
          <Button
            label="Camera"
            variant="outline"
            disabled={busy}
            icon={<Camera size={14} color={colors.navy.primary} />}
            onPress={() => void pickLogo('camera')}
          />
        </View>
      </View>
      {error && <Text style={styles.errText}>{error}</Text>}
    </View>
  );
}

export function VerificationDocumentUploader({
  documents,
  onDocumentsChange,
}: {
  documents: UploadedVerificationDoc[];
  onDocumentsChange: (next: UploadedVerificationDoc[]) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handlePickAndUpload = async () => {
    if (uploading) return;
    setError(null);
    setNotice(null);

    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'image/png',
          'image/jpeg',
          'text/plain',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      const mimeType =
        normalizeImageMime(asset.mimeType, asset.name) || asset.mimeType || 'application/pdf';

      const check = validateDocumentFile({
        name: asset.name,
        mimeType,
        size: asset.size,
      });
      if (!check.ok) {
        setError(check.error);
        return;
      }

      setUploading(true);
      const base64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const res = await apiClient<{ _id: string; fileName: string; sizeBytes?: number }>(
        ENDPOINTS.DOCUMENTS,
        {
          method: 'POST',
          body: JSON.stringify({
            title: `Verification: ${asset.name}`.slice(0, 140),
            fileName: asset.name,
            mimeType,
            contentBase64: base64,
            visibility: 'ADMIN_VERIFICATION',
          }),
        }
      );

      if (!res.success || !res.data?._id) {
        setError(res.error?.message || 'Document upload failed. Please retry.');
        return;
      }

      onDocumentsChange([
        ...documents,
        {
          title: 'Registration / Bar Certificate',
          documentId: res.data._id,
          fileName: res.data.fileName || asset.name,
          sizeBytes: res.data.sizeBytes ?? asset.size,
        },
      ]);
      setNotice(`Uploaded ${res.data.fileName || asset.name}.`);
    } catch {
      setError('Unable to upload document. Please check your connection and retry.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.section}>
      <Text style={styles.label}>Verification Documents (PDF, JPG, PNG, DOC, DOCX · Max 2 MB)</Text>
      {documents.map((doc, idx) => (
        <View key={`${doc.documentId || doc.fileName || idx}`} style={styles.docRow}>
          <FileText size={16} color={colors.brand.cyanDark} />
          <View style={styles.flex}>
            <Text style={styles.docName} numberOfLines={1}>
              {doc.fileName || doc.title}
            </Text>
            {doc.sizeBytes ? (
              <Text style={styles.docMeta}>{formatFileSize(doc.sizeBytes)}</Text>
            ) : null}
          </View>
          <Badge label="UPLOADED" tone="success" size="sm" />
          <Pressable
            onPress={() => onDocumentsChange(documents.filter((_, i) => i !== idx))}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Remove document"
          >
            <Trash2 size={15} color={colors.semantic.error} />
          </Pressable>
        </View>
      ))}
      <Button
        label={uploading ? 'Uploading...' : 'Select & Upload Document'}
        variant="outline"
        loading={uploading}
        disabled={uploading}
        icon={<Upload size={14} color={colors.navy.primary} />}
        onPress={() => void handlePickAndUpload()}
      />
      {notice && <Text style={styles.okText}>{notice}</Text>}
      {error && <Text style={styles.errText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xs, marginVertical: spacing.xs },
  label: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  logoPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.slate.border,
    backgroundColor: colors.canvas.cool,
  },
  logoPreview: { width: 64, height: 64, borderRadius: radii.sm, backgroundColor: colors.white },
  removeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: spacing.xs },
  removeText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.semantic.error },
  btnRow: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.slate.border,
    backgroundColor: colors.canvas.cool,
  },
  docName: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  docMeta: { fontSize: 10, color: colors.slate.muted },
  iconBtn: { padding: 4 },
  okText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.semantic.successText },
  errText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.semantic.error },
});
