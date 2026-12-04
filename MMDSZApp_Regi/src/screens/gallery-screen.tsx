import { Image } from 'expo-image';
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import type { GalleryFolder } from '@/src/constants/event-config';
import { GALLERY_FOLDERS } from '@/src/constants/gallery';
import type { GalleryImage } from '@/src/types/gallery';
import { colors } from '@/src/theme/colors';
import { screenStyles } from '@/src/theme/screen-styles';

type GalleryScreenProps = {
  selectedFolder: string | null;
  folders?: GalleryFolder[];
  images: GalleryImage[];
  folderCounts: Record<string, number>;
  imageCount: number;
  hasMoreImages: boolean;
  isLoadingMore: boolean;
  isUploading: boolean;
  onBack: () => void;
  onRefresh: (folder: string) => void;
  onSelectFolder: (folder: string) => void;
  onUploadImage: (folder: string) => void;
  onSelectImage: (image: GalleryImage, imageIds: string[]) => void;
  onLoadMore: () => void;
};

function getColumnCount(width: number) {
  if (width < 600) return 3;
  if (width >= 900) return 5;
  return 4;
}

export function GalleryScreen({
  selectedFolder,
  folders = GALLERY_FOLDERS,
  images,
  folderCounts,
  imageCount,
  hasMoreImages,
  isLoadingMore,
  isUploading,
  onBack,
  onRefresh,
  onSelectFolder,
  onUploadImage,
  onSelectImage,
  onLoadMore,
}: GalleryScreenProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const isMobileLayout = width < 900;
  const columns = getColumnCount(width);
  const horizontalPadding = width < 900 ? 12 : 24;
  const contentWidth = Math.min(width, 1200) - horizontalPadding * 2;
  const imageSize = Math.max(0, (contentWidth - (columns - 1) * 8) / columns);
  const selectedFolderInfo = folders.find(folder => folder.id === selectedFolder);
  const folderLabel = selectedFolderInfo ? t(selectedFolderInfo.nameKey) : selectedFolder ?? '';
  const folderCardColumns = width < 600 ? 2 : 3;
  const folderCardWidth = `${100 / folderCardColumns - 1.5}%` as `${number}%`;

  return (
    <SafeAreaView edges={['left', 'right']} style={screenStyles.container}>
      <View style={[screenStyles.webWrapper, width < 900 && screenStyles.mobileWebWrapper]}>
        <View style={styles.headerRow}>
          {selectedFolder ? (
            <TouchableOpacity onPress={onBack} accessibilityRole="button">
              <Text style={screenStyles.backText}>← {t('common.back')}</Text>
            </TouchableOpacity>
          ) : <View />}
          {selectedFolder ? (
            <TouchableOpacity onPress={() => onRefresh(selectedFolder)} accessibilityRole="button">
              <Text style={screenStyles.refreshText}>🔄 {t('common.refresh')}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {!selectedFolder ? (
          <>
            <Text style={[styles.title, width < 900 && screenStyles.mobileTitle]}>📸 {t('gallery.title')}</Text>
            <Text style={screenStyles.subtitle}>{t('gallery.chooseFolder')}</Text>
            <ScrollView
              style={styles.folderList}
              contentContainerStyle={styles.folderGrid}
              showsVerticalScrollIndicator={false}
            >
              {folders.map(folder => (
                <TouchableOpacity
                  key={folder.id}
                  style={[styles.folderCard, { width: folderCardWidth, minWidth: width >= 600 ? 220 : 0 }]}
                  onPress={() => onSelectFolder(folder.id)}
                  accessibilityRole="button"
                >
                  <Text style={styles.folderIcon}>{folder.icon}</Text>
                  <Text style={styles.folderName}>{t(folder.nameKey)}</Text>
                  <Text style={styles.folderCount}>
                    {folder.id in folderCounts
                      ? t('gallery.imageCount', { count: folderCounts[folder.id] })
                      : t('common.loading')}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        ) : (
          <>
            <View style={styles.folderHeading}>
              <View style={styles.folderHeadingText}>
                <Text style={styles.folderTitle} numberOfLines={1}>📁 {folderLabel}</Text>
                <Text style={styles.folderCount}>{t('gallery.imageCount', { count: imageCount })}</Text>
              </View>
              {!isMobileLayout && (
                <TouchableOpacity
                  style={styles.inlineUploadButton}
                  onPress={() => onUploadImage(selectedFolder)}
                  disabled={isUploading}
                  accessibilityRole="button"
                >
                  <Text style={styles.uploadButtonText}>{isUploading ? t('common.uploading') : `+ ${t('common.upload')}`}</Text>
                </TouchableOpacity>
              )}
            </View>
            {images.length === 0 ? (
              <View style={styles.emptyStateContainer}>
                <Text style={styles.emptyState}>{t('gallery.empty')}</Text>
              </View>
            ) : (
              <FlatList
                key={`gallery-grid-${columns}`}
                style={styles.imageList}
                data={images}
                numColumns={columns}
                keyExtractor={image => image.id}
                columnWrapperStyle={styles.imageRow}
                contentContainerStyle={styles.imageGridContent}
                showsVerticalScrollIndicator={false}
                initialNumToRender={24}
                windowSize={5}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.galleryTile, { width: imageSize, height: imageSize }]}
                    onPress={() => onSelectImage(item, images.map(image => image.id))}
                    accessibilityRole="button"
                    accessibilityLabel={t('gallery.openImage')}
                  >
                    <Image source={{ uri: item.thumb ?? item.image }} style={styles.galleryImage} contentFit="cover" />
                  </TouchableOpacity>
                )}
                ListFooterComponent={hasMoreImages ? (
                  <TouchableOpacity
                    style={styles.loadMoreButton}
                    onPress={onLoadMore}
                    disabled={isLoadingMore}
                    accessibilityRole="button"
                  >
                    <Text style={styles.loadMoreText}>
                      {isLoadingMore ? t('common.loading') : t('gallery.loadMore')}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              />
            )}
            {isMobileLayout && (
              <TouchableOpacity
                style={styles.floatingUploadButton}
                onPress={() => onUploadImage(selectedFolder)}
                disabled={isUploading}
                accessibilityRole="button"
                accessibilityLabel={t('common.upload')}
              >
                <Text style={styles.floatingUploadText}>{isUploading ? '…' : '+'}</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, minHeight: 22 },
  title: { fontSize: 20, fontWeight: 'bold', color: colors.text, marginBottom: 6, textAlign: 'center', letterSpacing: 1, marginTop: 15 },
  folderList: { flex: 1, width: '100%', marginTop: 10 },
  folderGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingBottom: 16 },
  folderCard: { height: 160, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  folderIcon: { fontSize: 36, marginBottom: 8 },
  folderName: { color: colors.text, fontWeight: 'bold', fontSize: 14, textAlign: 'center' },
  folderCount: { color: colors.textMuted, fontSize: 12, marginTop: 5 },
  folderHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 12, gap: 12 },
  folderHeadingText: { flex: 1 },
  folderTitle: { color: colors.text, fontSize: 20, fontWeight: 'bold' },
  inlineUploadButton: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  uploadButtonText: { color: colors.text, fontWeight: 'bold', textAlign: 'center' },
  imageList: { flex: 1, width: '100%' },
  imageGridContent: { paddingBottom: 24 },
  imageRow: { gap: 8, marginBottom: 8 },
  galleryTile: { overflow: 'hidden', borderRadius: 8, backgroundColor: colors.surface },
  galleryImage: { width: '100%', height: '100%' },
  emptyStateContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  emptyState: { textAlign: 'center', color: colors.textSubtle },
  loadMoreButton: { alignSelf: 'center', marginTop: 12, marginBottom: 8, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, backgroundColor: colors.surfaceHover },
  loadMoreText: { color: colors.text, fontWeight: 'bold' },
  floatingUploadButton: { position: 'absolute', right: 20, bottom: 92, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 5 },
  floatingUploadText: { color: colors.text, fontSize: 32, lineHeight: 36, fontWeight: '300' },
});
