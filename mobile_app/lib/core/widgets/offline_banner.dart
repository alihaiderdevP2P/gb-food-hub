import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/core/theme/app_theme.dart';
import 'package:gb_foodhub/features/home/presentation/catalog_providers.dart';
import 'package:intl/intl.dart';

class OfflineBanner extends ConsumerWidget {
  const OfflineBanner({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isOnline = ref.watch(isOnlineProvider).valueOrNull ?? true;
    final syncState = ref.watch(catalogSyncProvider);
    final lastSync = syncState.valueOrNull;
    final syncing = syncState.isLoading;

    if (isOnline && !syncing && lastSync != null) {
      return const SizedBox.shrink();
    }

    final lastSyncLabel = lastSync == null ? 'Not synced yet' : _formatLastSync(lastSync);
    final title = syncing
        ? 'Syncing catalog...'
        : isOnline
            ? 'Updating saved catalog'
            : 'Offline mode';
    final subtitle = isOnline
        ? 'Last synced $lastSyncLabel'
        : lastSync == null
            ? 'Connect once to browse restaurants offline.'
            : 'Showing saved data · Last synced $lastSyncLabel';

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
      child: Material(
        color: isOnline ? const Color(0xFFE8F5E9) : const Color(0xFFFFF3E8),
        borderRadius: BorderRadius.circular(18),
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: isOnline && !syncing ? () => invalidateCatalogData(ref) : null,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            child: Row(
              children: [
                Icon(
                  syncing
                      ? Icons.sync
                      : isOnline
                          ? Icons.cloud_done_outlined
                          : Icons.cloud_off_outlined,
                  color: isOnline ? const Color(0xFF2E7D32) : AppColors.burnt,
                  size: 22,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: TextStyle(
                          fontWeight: FontWeight.w800,
                          color: isOnline ? const Color(0xFF1B5E20) : AppColors.burnt,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        subtitle,
                        style: TextStyle(
                          fontSize: 12,
                          color: isOnline ? const Color(0xFF33691E) : AppColors.cocoa,
                        ),
                      ),
                    ],
                  ),
                ),
                if (syncing)
                  const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                else if (isOnline)
                  IconButton(
                    tooltip: 'Sync now',
                    onPressed: () => invalidateCatalogData(ref),
                    icon: const Icon(Icons.refresh_rounded, color: Color(0xFF2E7D32)),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  String _formatLastSync(DateTime value) {
    final now = DateTime.now();
    final difference = now.difference(value);
    if (difference.inMinutes < 1) return 'just now';
    if (difference.inHours < 1) return '${difference.inMinutes} min ago';
    if (difference.inHours < 24) return '${difference.inHours} hr ago';
    return DateFormat('MMM d, h:mm a').format(value);
  }
}
