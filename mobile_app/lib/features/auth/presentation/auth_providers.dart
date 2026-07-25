import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/features/auth/data/supabase_auth_repository.dart';
import 'package:gb_foodhub/features/auth/domain/auth_repository.dart';
import 'package:gb_foodhub/services/supabase_service.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return SupabaseAuthRepository(ref.watch(supabaseClientProvider));
});

final authSessionProvider = StreamProvider<Session?>((ref) {
  return ref.watch(supabaseClientProvider).auth.onAuthStateChange.map((event) => event.session);
});

final currentProfileProvider = FutureProvider<UserProfile?>((ref) async {
  ref.watch(authSessionProvider);
  return ref.watch(authRepositoryProvider).fetchCurrentProfile();
});

final isSignedInProvider = Provider<bool>((ref) {
  return ref.watch(authSessionProvider).valueOrNull != null;
});
